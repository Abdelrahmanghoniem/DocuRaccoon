"use client";

import { useEffect, useRef, useState } from "react";
import type { OfficeScene } from "./office-scene";

const QUIPS = ["Careful. That is evidence.", "I found this in your README.", "You saw nothing. The docs saw nothing.", "Good hands. Can you type?"];

/** The 3D office behind the home page. The sections in `stops` decide where the raccoon is. */
export function Office({ stops }: { stops: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const follower = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "live" | "still">("loading");
  const [quip, setQuip] = useState<string>();

  useEffect(() => {
    let isActive = true;
    let office: OfficeScene | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let quipNumber = 0;

    /** Which section is in the middle of the window, as a fraction between their centres. */
    const follow = () => {
      const middle = window.innerHeight / 2;
      const centres = [...document.querySelectorAll(`#${stops} > section`)].map((section) => {
        const { top, height } = section.getBoundingClientRect();
        return top + height / 2 - middle;
      });
      const next = centres.findIndex((centre) => centre > 0);
      if (next === 0) return office?.setProgress(0);
      if (next === -1) return office?.setProgress(centres.length - 1);
      const before = centres[next - 1] ?? 0;
      const after = centres[next] ?? 0;
      office?.setProgress(next - 1 + -before / (after - before));
    };
    const click = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a, button, .sheet")) return;
      if (!office?.click(event.clientX, event.clientY)) return;
      setQuip(QUIPS[quipNumber++ % QUIPS.length]);
      clearTimeout(timer);
      timer = setTimeout(() => setQuip(undefined), 3_200);
    };

    async function start() {
      try {
        const { prefersStillness } = await import("./stage");
        if (prefersStillness()) return setState("still");
        const { startOffice } = await import("./office-scene");
        if (!isActive || !canvas.current) return;
        const started = await startOffice({
          canvas: canvas.current,
          onMove: (x, y) => follower.current?.style.setProperty("transform", `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`),
        });
        if (!isActive) return started.dispose();
        office = started;
        follow();
        setState("live");
      } catch {
        // No WebGL, or the download failed. The sections carry the whole story without it.
        if (isActive) setState("still");
      }
    }
    void start();
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    window.addEventListener("click", click);
    return () => {
      isActive = false;
      clearTimeout(timer);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
      window.removeEventListener("click", click);
      office?.dispose();
    };
  }, [stops]);

  return (
    <div className="office" data-state={state} aria-hidden="true">
      <canvas ref={canvas} />
      <div className="shelf-follower" ref={follower}>
        {quip && <p className="bubble">{quip}</p>}
      </div>
    </div>
  );
}
