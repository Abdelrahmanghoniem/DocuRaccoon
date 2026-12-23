/** Keeps an element at the raccoon's head. The bubble uses `--across` (0 left, 1 right) to stay inside the screen. */
export function moveFollower(follower: HTMLElement | null, x: number, y: number) {
  if (!follower) return;
  const across = Math.min(1, Math.max(0, x / window.innerWidth));
  follower.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  follower.style.setProperty("--across", across.toFixed(3));
  follower.dataset.side = across > 0.6 ? "left" : "right";
}
