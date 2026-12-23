"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CompanionScene } from "./companion-scene";
import { raccoonStore } from "./store";

const STORAGE_KEY = "raccoon-hidden";
const BUBBLE_MS = 6_500;
const QUIPS = [
  "I never touch your code. I only read it.",
  "Every line number I give you is real.",
  "A README is a witness statement.",
  "Trust, but grep.",
  "I work nights. It suits me.",
  "If I am not sure, I say so.",
];

const visibility = {
  listeners: new Set<() => void>(),
  subscribe(listener: () => void) {
    visibility.listeners.add(listener);
    return () => {
      visibility.listeners.delete(listener);
    };
  },
  // Storage can be blocked. Then the choice lasts as long as the page.
  fallback: false,
  isHidden() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return visibility.fallback;
    }
  },
  set(isHidden: boolean) {
    visibility.fallback = isHidden;
    try {
      localStorage.setItem(STORAGE_KEY, isHidden ? "1" : "0");
    } catch {}
    for (const listener of visibility.listeners) listener();
  },
};

/** The raccoon's shelf at the bottom of every app page. */
export function Companion() {
  const isHidden = useSyncExternalStore(visibility.subscribe, visibility.isHidden, () => false);
  return isHidden ? (
    <button type="button" className="shelf-call" onClick={() => visibility.set(false)}>
      Call the raccoon
    </button>
  ) : (
    <Shelf />
  );
}

function Shelf() {
  const scene = useSyncExternalStore(raccoonStore.subscribe, raccoonStore.get, raccoonStore.getOnServer);
  const canvas = useRef<HTMLCanvasElement>(null);
  const follower = useRef<HTMLDivElement>(null);
  const companion = useRef<CompanionScene>(undefined);
  const [state, setState] = useState<"loading" | "live" | "still">("loading");
  const [quip, setQuip] = useState<{ text: string; scene: typeof scene }>();
  const [expired, setExpired] = useState<string>();

  useEffect(() => {
    let isActive = true;
    async function start() {
      try {
        const { prefersStillness } = await import("./stage");
        if (prefersStillness()) return setState("still");
        const { startCompanion } = await import("./companion-scene");
        if (!isActive || !canvas.current) return;
        const started = await startCompanion({
          canvas: canvas.current,
          onMove: (x, y) => {
            if (!follower.current) return;
            follower.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            follower.current.dataset.side = x > window.innerWidth * 0.6 ? "left" : "right";
          },
        });
        if (!isActive) return started.dispose();
        companion.current = started;
        setState("live");
      } catch {
        // No WebGL, or the download failed. The page works without it.
        if (isActive) setState("still");
      }
    }
    void start();
    return () => {
      isActive = false;
      companion.current?.dispose();
      companion.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (state === "live") companion.current?.setMood(scene.mood);
  }, [scene, state]);

  const text = quip?.scene === scene ? quip.text : scene.line;
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => setExpired(text), BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  function pet() {
    companion.current?.pet();
    const others = QUIPS.filter((item) => item !== text);
    setExpired(undefined);
    setQuip({ text: others[Math.floor(Math.random() * others.length)] ?? "", scene });
  }

  return (
    <aside className="shelf" data-mood={scene.mood} data-state={state} aria-label="Raccoon">
      <canvas ref={canvas} aria-hidden="true" />
      {state === "still" && (
        <Image className="shelf-still" src={`/raccoon/${scene.mood}.webp`} alt="" width={240} height={180} unoptimized />
      )}
      {state === "live" && (
        <div className="shelf-follower" ref={follower} aria-hidden="true">
          <div className="shelf-pet" onClick={pet} />
          {text && text !== expired && <p className="bubble">{text}</p>}
          {scene.mood === "asleep" && <span className="snore">z z z</span>}
        </div>
      )}
      <button type="button" className="shelf-hide" onClick={() => visibility.set(true)}>
        Hide <span className="visually-hidden">the raccoon</span>
      </button>
    </aside>
  );
}
