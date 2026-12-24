import type { Mood } from "./mood";

export interface Scene {
  mood: Mood;
  /** What it says when the mood starts. Decoration only: the page says everything that matters. */
  line?: string;
}

const IDLE: Scene = { mood: "idle" };
let scene = IDLE;
const listeners = new Set<() => void>();

/** Lets a page direct the one raccoon in the layout, so it keeps walking when the page changes. */
export const raccoonStore = {
  get: () => scene,
  getOnServer: () => IDLE,
  set(next: Scene) {
    scene = next;
    for (const listener of listeners) listener();
  },
  /** Only the page that set a scene may end it: the next page may already have set its own. */
  end(ended: Scene) {
    if (scene === ended) raccoonStore.set(IDLE);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
