"use client";

import { useEffect } from "react";
import { raccoonStore, type Scene } from "./store";

/** Put on a page to tell the raccoon in the layout how the page's facts look. */
export function RaccoonMood({ mood, line }: Scene) {
  useEffect(() => {
    const scene: Scene = { mood, line };
    raccoonStore.set(scene);
    return () => raccoonStore.end(scene);
  }, [mood, line]);
  return null;
}
