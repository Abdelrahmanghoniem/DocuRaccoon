"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CompanionScene } from "./companion-scene";
import type { Reaction } from "./mood";

const STORAGE_KEY = "raccoon-hidden";
/** Smaller screens get the still picture, which saves them the 3D engine and the model. */
const HAS_ROOM_FOR_3D = "(min-width: 48rem)";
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

/** The raccoon beside a page's heading. It acts out what the server reported; the page says the same in words. */
export function Companion(reaction: Reaction) {
  const isHidden = useSyncExternalStore(visibility.subscribe, visibility.isHidden, () => false);
  return isHidden ? (
    <button type="button" className="raccoon-toggle raccoon-call" onClick={() => visibility.set(false)}>
      Call the raccoon
    </button>
  ) : (
    <Raccoon {...reaction} />
  );
}

function Raccoon({ mood, line }: Reaction) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const companion = useRef<CompanionScene>(undefined);
  const [isLive, setIsLive] = useState(false);
  const [quip, setQuip] = useState<{ text: string; insteadOf?: string }>();

  useEffect(() => {
    let isActive = true;
    async function start() {
      try {
        if (!window.matchMedia(HAS_ROOM_FOR_3D).matches) return;
        const { prefersStillness } = await import("./stage");
        if (prefersStillness()) return;
        const { startCompanion } = await import("./companion-scene");
        if (!isActive || !canvas.current) return;
        const started = await startCompanion(canvas.current);
        if (!isActive) return started.dispose();
        companion.current = started;
        setIsLive(true);
      } catch {
        // No WebGL, or the download failed. The still picture stays.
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
    if (isLive) companion.current?.setMood(mood);
  }, [mood, isLive]);

  // A new line from the page wins over an old quip.
  const text = quip && quip.insteadOf === line ? quip.text : line;
  function pet() {
    companion.current?.pet();
    const others = QUIPS.filter((item) => item !== text);
    setQuip({ text: others[Math.floor(Math.random() * others.length)] ?? "", insteadOf: line });
  }

  return (
    <aside className="raccoon" data-mood={mood} data-live={isLive || undefined} aria-label="Raccoon">
      <div className="raccoon-stage" aria-hidden="true" onClick={pet}>
        {text && (
          <p className="bubble" key={text}>
            {text}
          </p>
        )}
        <canvas ref={canvas} />
        <Image src={`/raccoon/${mood}.webp`} alt="" width={240} height={180} unoptimized />
      </div>
      <button type="button" className="raccoon-toggle" onClick={() => visibility.set(true)}>
        Hide <span className="visually-hidden">the raccoon</span>
      </button>
    </aside>
  );
}
