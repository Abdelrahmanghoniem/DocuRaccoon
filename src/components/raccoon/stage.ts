import * as THREE from "three";

const MAX_PIXEL_RATIO = 1.75;
/** After a pause the clock jumps; one long frame would throw the raccoon across the room. */
const LONGEST_FRAME = 0.05;

export interface StageOptions {
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  onResize: (width: number, height: number) => void;
  onFrame: (dt: number) => void;
}

/** Draws a scene while its canvas is on screen and the tab is in front. Throws when WebGL is not available. */
export function startStage({ canvas, scene, camera, onResize, onFrame }: StageOptions): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio));

  let frame = 0;
  let last = 0;
  let isOnScreen = true;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(LONGEST_FRAME, (now - last) / 1000);
    last = now;
    onFrame(dt);
    renderer.render(scene, camera);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (document.hidden || !isOnScreen) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    onResize(width, height);
    camera.updateProjectionMatrix();
    // Resizing clears the canvas, and the next frame may be a while away.
    renderer.render(scene, camera);
  };

  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    isOnScreen = entry?.isIntersecting ?? true;
    update();
  });
  sizes.observe(canvas);
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", update);
  resize();
  update();

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    visibility.disconnect();
    document.removeEventListener("visibilitychange", update);
    scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.geometry.dispose();
      for (const material of [node.material].flat()) {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
        material.dispose();
      }
    });
    renderer.dispose();
  };
}

export const prefersStillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
