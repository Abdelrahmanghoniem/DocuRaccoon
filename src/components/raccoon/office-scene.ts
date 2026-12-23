import * as THREE from "three";
import { createBoard, createCodeDesk, createCornerWithBed, createDoor, createPictureFrame, createReadingDesk, createRoom, createRug, createWindow, forgetMaterials } from "./office-props";
import { Papers } from "./papers";
import { damp, dampAngle, Raccoon, type Act } from "./rig";
import { startStage } from "./stage";

/** Metres between two stops of the walk. */
const STEP = 4.4;
/** What it does at each stop, in the order of the page's sections. */
const STOPS: Act[] = ["stand", "search", "unsure", "found", "sit"];
const LAST = STOPS.length - 1;
const FASTEST = 3.2;
const FIELD_OF_VIEW = 26;

export interface OfficeScene {
  /** 0 at the first section, 1 at the second, and so on. */
  setProgress: (progress: number) => void;
  /** Reacts when the click was on the raccoon. */
  click: (x: number, y: number) => boolean;
  dispose: () => void;
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Where its head is, in pixels from the canvas's top left corner. */
  onMove: (x: number, y: number) => void;
}

/** The home page's office. Scrolling walks the raccoon through it. */
export async function startOffice({ canvas, onMove }: Options): Promise<OfficeScene> {
  const raccoon = await Raccoon.load();
  forgetMaterials();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x142a23);
  scene.fog = new THREE.Fog(0x142a23, 9, 19);
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40);
  const papers = new Papers(14);
  const { lights, follow } = createLights();
  scene.add(
    raccoon.root,
    papers.root,
    ...lights,
    createRoom(-9, LAST * STEP + 9),
    createDoor(-0.95),
    createWindow(1.3),
    createRug(0.3, 3.4),
    createReadingDesk(STEP + 0.1),
    createPictureFrame(STEP - 1.6, 1.7, 0),
    createCodeDesk(STEP * 2 + 0.2),
    createPictureFrame(STEP * 2 + 1.75, 1.75, 1),
    createRug(STEP * 2, 2.8),
    createBoard(STEP * 3 + 0.1),
    createWindow(STEP * 4 - 1.5),
    createCornerWithBed(STEP * 4 + 0.4),
  );

  let progress = 0;
  let x = -1.4;
  let heading = Math.PI / 2;
  let cameraX = 0;
  let isWide = true;
  let nextToss = 0;
  let time = 0;
  let surprise = 0;
  const pointer = new THREE.Vector2();
  const lookAt = new THREE.Vector3();
  let pointerSeen = -10;

  const onFrame = (dt: number) => {
    time += dt;
    const stop = THREE.MathUtils.clamp(Math.round(progress), 0, LAST);
    // It waits at a stop while that section is read, and walks between sections.
    const share = progress - stop;
    const between = Math.sign(share) * THREE.MathUtils.smoothstep(Math.abs(share), 0.22, 0.5) * 0.5;
    const distance = (stop + between) * STEP - x;
    const isWalking = Math.abs(distance) > (raccoon.speed > 0.1 ? 0.03 : 0.12);
    const wanted = isWalking ? Math.min(FASTEST, 0.3 + Math.abs(distance) * 1.5) : 0;
    raccoon.speed = damp(raccoon.speed, wanted, isWalking ? 4 : 10, dt);
    if (isWalking) x += Math.sign(distance) * Math.min(Math.abs(distance), raccoon.speed * dt);
    heading = dampAngle(heading, isWalking ? (Math.sign(distance) * Math.PI) / 2 : restingHeading(stop), isWalking ? 8 : 4, dt);

    surprise -= dt;
    const isHere = !isWalking && Math.abs(share) < 0.4;
    raccoon.do(surprise > 0 ? "found" : isHere ? (STOPS[stop] ?? "stand") : "stand");
    if (time - pointerSeen < 5) {
      lookAt.set(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(4.6).add(camera.position);
      raccoon.lookAt = lookAt;
    } else raccoon.lookAt = isWalking ? null : camera.position;
    raccoon.root.position.set(x, 0, 0.5);
    raccoon.root.rotation.y = heading;
    raccoon.update(dt);

    if (raccoon.doing === "search" && !isWalking && time > nextToss) {
      papers.toss(new THREE.Vector3(x + Math.sin(heading) * 0.45, 0.06, 0.5 + Math.cos(heading) * 0.42));
      nextToss = time + 0.3 + Math.random() * 0.35;
    }
    papers.update(dt);

    cameraX = damp(cameraX, x, 3.2, dt);
    const sway = time - pointerSeen < 5 ? pointer.x * 0.12 : 0;
    camera.position.x = damp(camera.position.x, cameraX + sway, 3, dt);
    camera.lookAt(camera.position.x - sway * 0.6, isWide ? 0.98 : 0.95, 0);
    follow(cameraX);
    const head = new THREE.Vector3(x + Math.sin(heading) * 0.36, 0.82, 0.5 + Math.cos(heading) * 0.36).project(camera);
    onMove(((head.x + 1) / 2) * canvas.clientWidth, ((1 - head.y) / 2) * canvas.clientHeight);
  };

  const dispose = startStage({
    canvas,
    scene,
    camera,
    onFrame,
    onResize: (width, height) => {
      isWide = width / height > 1.05;
      // Phones need more distance to fit the whole raccoon, and keep it below the text.
      camera.position.set(cameraX, 1.35, isWide ? 6.1 : 7.9);
      const shiftX = isWide ? -width * 0.2 : 0;
      const shiftY = isWide ? -height * 0.05 : -height * 0.2;
      camera.setViewOffset(width, height, shiftX, shiftY, width, height);
    },
  });

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const area = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - area.left) / area.width) * 2 - 1, 1 - ((event.clientY - area.top) / area.height) * 2);
    pointerSeen = time;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  return {
    setProgress(next) {
      progress = next;
    },
    click(clientX, clientY) {
      const area = canvas.getBoundingClientRect();
      const at = new THREE.Vector2(((clientX - area.left) / area.width) * 2 - 1, 1 - ((clientY - area.top) / area.height) * 2);
      const caster = new THREE.Raycaster();
      caster.setFromCamera(at, camera);
      const body = new THREE.Sphere(new THREE.Vector3(x, 0.42, 0.5), 0.55);
      if (!caster.ray.intersectsSphere(body)) return false;
      surprise = 2.6;
      return true;
    },
    dispose() {
      window.removeEventListener("pointermove", onPointerMove);
      dispose();
    },
  };
}

/** Half turned to the visitor, and towards what it is working on. */
const restingHeading = (stop: number) => [0.75, 0.95, -0.7, 0.7, 0.45][stop] ?? 0.7;

function createLights() {
  const sky = new THREE.HemisphereLight(0xffeccb, 0x2c463b, 1.7);
  const lamp = new THREE.DirectionalLight(0xffd9a0, 2.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  Object.assign(lamp.shadow.camera, { left: -4, right: 4, top: 3.5, bottom: -1.5, near: 0.5, far: 14 });
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.02;
  const moon = new THREE.DirectionalLight(0x86b4d8, 0.7);
  moon.position.set(-3, 3, -2);
  const follow = (x: number) => {
    lamp.position.set(x + 2, 5, 5);
    lamp.target.position.set(x, 0.4, 0);
    moon.position.x = x - 3;
    moon.target.position.set(x, 0.5, 0.5);
  };
  return { lights: [sky, lamp, lamp.target, moon, moon.target], follow };
}
