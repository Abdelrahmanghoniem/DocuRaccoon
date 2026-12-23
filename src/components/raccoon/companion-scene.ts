import * as THREE from "three";
import type { Mood } from "./mood";
import { Papers } from "./papers";
import { damp, dampAngle, Raccoon, type Act } from "./rig";
import { startStage } from "./stage";

/** How much of the world fits in the strip from top to bottom, in raccoon lengths. */
const VIEW_HEIGHT = 1.22;
const TALLEST_RACCOON_PX = 190;
const WALK = 0.5;
const RUN = 2.1;
const FIELD_OF_VIEW = 14;

const ACT_OF: Record<Mood, Act> = {
  idle: "stand",
  search: "search",
  found: "found",
  nothing: "nothing",
  unsure: "unsure",
  asleep: "sleep",
};
/** How long a reaction lasts before it starts to stroll again. */
const REACTION_SECONDS = 9;

export interface CompanionScene {
  setMood: (mood: Mood) => void;
  pet: () => void;
  dispose: () => void;
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Where the raccoon's head is, in pixels from the canvas's top left corner. */
  onMove: (x: number, y: number) => void;
}

/** The raccoon that strolls along the bottom of the app. */
export async function startCompanion({ canvas, onMove }: Options): Promise<CompanionScene> {
  const raccoon = await Raccoon.load();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50);
  const papers = new Papers(12);
  scene.add(raccoon.root, papers.root, ...createLights(), createFloor());

  let mood: Mood = "idle";
  let halfWidth = 2;
  let unitPx = 100;
  let height = 100;
  // It comes in from the right, clamped to the shelf once that is measured.
  let x = 1000;
  let heading = -0.6;
  let destination: { x: number; speed: number } | null = null;
  let act: Act = "stand";
  let patience = 1.5;
  let reactionLeft = 0;
  let nextToss = 0;
  const cursor = new THREE.Vector3(0, 1, 6);
  let cursorSeen = -10;
  let time = 0;

  const room = () => Math.max(0, halfWidth - 1.05);
  const goTo = (to: number, speed: number) => {
    destination = { x: THREE.MathUtils.clamp(to, -room(), room()), speed };
  };
  /** Mostly stays beside the text, and crosses it now and then. */
  const stroll = () => {
    const isCrossing = Math.random() < 0.22;
    const side = (Math.sign(x) || 1) * (isCrossing ? -1 : 1);
    goTo(side * Math.max(0, room() - Math.random() * 0.9), isCrossing && Math.random() < 0.5 ? RUN : WALK);
  };
  const react = (next: Mood) => {
    act = ACT_OF[next];
    reactionLeft = REACTION_SECONDS;
    papers.clear();
    if (next === "found" || next === "search") goTo(x * 0.55, RUN);
    else destination = null;
  };

  /** What to do once it stands still and has waited long enough. */
  const decide = () => {
    if (mood === "asleep") {
      act = "sleep";
      patience = 1;
    } else if (mood === "search") {
      if (act === "search") goTo((Math.random() * 2 - 1) * room(), RUN);
      act = "search";
      patience = 2.4 + Math.random() * 2;
    } else {
      const wantsToSit = act === "stand" && Math.random() < 0.35;
      act = wantsToSit ? "sit" : "stand";
      if (!wantsToSit) stroll();
      patience = 3 + Math.random() * 5;
    }
  };

  const onFrame = (dt: number) => {
    time += dt;
    reactionLeft -= dt;
    if (destination) {
      const distance = destination.x - x;
      const speed = Math.min(destination.speed, 0.25 + Math.abs(distance) * 1.6);
      raccoon.speed = damp(raccoon.speed, speed, 5, dt);
      x += Math.sign(distance) * Math.min(Math.abs(distance), raccoon.speed * dt);
      heading = dampAngle(heading, Math.sign(distance) * (Math.PI / 2 - 0.12), 7, dt);
      if (Math.abs(distance) < 0.03) destination = null;
    } else {
      raccoon.speed = damp(raccoon.speed, 0, 9, dt);
      const towards = Math.sign(heading) || 1;
      heading = dampAngle(heading, towards * 0.72, 4, dt);
      if (reactionLeft <= 0 || mood === "search") patience -= dt;
      if (patience <= 0) decide();
    }
    raccoon.do(act);
    raccoon.lookAt = time - cursorSeen < 4 ? cursor : reactionLeft > 0 ? camera.position : null;
    raccoon.root.position.x = x;
    raccoon.root.rotation.y = heading;
    raccoon.update(dt);

    if (act === "search" && !destination && time > nextToss) {
      papers.toss(new THREE.Vector3(x + Math.sin(heading) * 0.45, 0.06, Math.cos(heading) * 0.4));
      nextToss = time + 0.28 + Math.random() * 0.3;
    }
    papers.update(dt);
    onMove((x + halfWidth) * unitPx + Math.sin(heading) * unitPx * 0.4, height - unitPx * 0.95);
  };

  const dispose = startStage({
    canvas,
    scene,
    camera,
    onFrame,
    onResize: (width, newHeight) => {
      height = newHeight;
      unitPx = Math.min(height / VIEW_HEIGHT, TALLEST_RACCOON_PX);
      const viewHeight = height / unitPx;
      halfWidth = width / unitPx / 2;
      const distance = viewHeight / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
      camera.position.set(0, viewHeight / 2 - 0.1 + 0.5, distance);
      camera.lookAt(0, viewHeight / 2 - 0.1, 0);
      x = THREE.MathUtils.clamp(x, -room(), room());
    },
  });

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    cursor.set((event.clientX - box.left) / unitPx - halfWidth, (box.bottom - event.clientY) / unitPx, 1.6);
    cursorSeen = time;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  return {
    setMood(next) {
      mood = next;
      react(next);
    },
    pet() {
      destination = null;
      act = act === "sit" ? "unsure" : "sit";
      reactionLeft = 4;
      patience = 0.5;
    },
    dispose() {
      window.removeEventListener("pointermove", onPointerMove);
      dispose();
    },
  };
}

function createLights(): THREE.Object3D[] {
  const sky = new THREE.HemisphereLight(0xfff3df, 0x3b4a40, 2.3);
  const lamp = new THREE.DirectionalLight(0xffdfae, 2.6);
  lamp.position.set(1.5, 4, 3.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 512);
  Object.assign(lamp.shadow.camera, { left: -9, right: 9, top: 2, bottom: -2, near: 0.5, far: 12 });
  lamp.shadow.radius = 4;
  return [sky, lamp];
}

/** Shows only shadows; the floor itself is drawn by CSS. */
function createFloor(): THREE.Mesh {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 4), new THREE.ShadowMaterial({ opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}
