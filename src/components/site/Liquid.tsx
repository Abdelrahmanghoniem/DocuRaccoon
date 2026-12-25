"use client";

import { useEffect, useRef } from "react";
import type { LiquidLayout, LiquidScene } from "./liquid-scene";

/** The moment that is shown when nothing may move. */
const STILL = 12;

/**
 * Glossy blobs behind a dark section, which must have the class "has-liquid". Only decoration. The stylesheet draws a
 * still gradient, which stays when this device cannot draw the blobs.
 */
export function Liquid({ layout }: { layout: LiquidLayout }) {
  const holder = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = holder.current;
    if (!element) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(pointer: fine)");
    const target = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };
    let scene: LiquidScene | null = null;
    let requested = false;
    let gone = false;
    let onScreen = false;
    let frame = 0;
    let last = 0;
    let seconds = STILL;

    function tick(now: number) {
      // After a pause it goes on from where it was, without a jump.
      const step = Math.min((now - last) / 1000, 0.05);
      last = now;
      seconds += step;
      const ease = 1 - Math.exp(-step * 2.5);
      lean.x += (target.x - lean.x) * ease;
      lean.y += (target.y - lean.y) * ease;
      scene?.draw(seconds, lean.x, lean.y);
      frame = requestAnimationFrame(tick);
    }

    function update() {
      cancelAnimationFrame(frame);
      if (!scene) return;
      if (reduced.matches) scene.draw(STILL, 0, 0);
      else if (onScreen && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    function fit() {
      if (!scene || !element || element.clientWidth === 0 || element.clientHeight === 0) return;
      scene.resize(element.clientWidth, element.clientHeight);
      // Changing the size empties the canvas, so fill it before the next paint.
      if (reduced.matches) scene.draw(STILL, 0, 0);
      else scene.draw(seconds, lean.x, lean.y);
    }

    function drop() {
      cancelAnimationFrame(frame);
      scene?.destroy();
      scene = null;
      element?.removeAttribute("data-live");
    }

    async function load() {
      requested = true;
      try {
        const { createLiquidScene } = await import("./liquid-scene");
        if (gone || !element) return;
        scene = createLiquidScene(layout);
        if (!scene) return;
        scene.canvas.addEventListener("webglcontextlost", drop, { once: true });
        element.append(scene.canvas);
        fit();
        element.setAttribute("data-live", "");
        update();
      } catch {
        // The gradient is enough. A background must never break the page.
        drop();
      }
    }

    function follow(event: PointerEvent) {
      if (!mouse.matches) return;
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = 1 - (event.clientY / window.innerHeight) * 2;
    }

    const seen = new IntersectionObserver(
      ([entry]) => {
        // A hidden section has no size, so nothing is loaded for it.
        onScreen = entry !== undefined && entry.isIntersecting && entry.boundingClientRect.height > 0;
        if (onScreen && !requested) void load();
        else update();
      },
      { rootMargin: "120px" },
    );
    const sized = new ResizeObserver(fit);

    seen.observe(element);
    sized.observe(element);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pointermove", follow, { passive: true });

    return () => {
      gone = true;
      seen.disconnect();
      sized.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pointermove", follow);
      scene?.canvas.removeEventListener("webglcontextlost", drop);
      drop();
    };
  }, [layout]);

  return <span ref={holder} className="liquid" data-layout={layout} aria-hidden="true" />;
}
