import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** What the body does while it stands still. Walking and running come from the speed. */
export type Act = "stand" | "search" | "found" | "nothing" | "unsure" | "sleep" | "sit";

const MODEL_URL = "/raccoon/raccoon.glb";
/** Speeds at which the clips' feet do not slide, in body lengths per second. */
const WALK_SPEED = 0.43;
const RUN_SPEED = 2;
const GROUND = 0.352;
const TAIL_RADIUS = 0.075;
/** The model was sculpted looking to one side of its own nose. */
const HEAD_TURN = -0.37;

// Bones of the generated skeleton, by number.
const HIPS = 0;
const NECK = 3;
const HEAD = 4;
const SNOUT = 8;
const EARS = [9, 11] as const;
const TAIL = [23, 24, 25, 26, 27, 28];
/** Joints from the hip or shoulder to the wrist or ankle, then the paw they carry. */
const LEGS = [
  { joints: [14, 15, 16], paw: 17, isFront: true },
  { joints: [19, 20, 21], paw: 22, isFront: true },
  { joints: [29, 30, 31], paw: 32, isFront: false },
  { joints: [34, 35, 36], paw: 37, isFront: false },
];

/** Every number here follows its target like a spring, so poses blend and overshoot a little. */
interface Pose {
  lift: number;
  /** Chest up, hips down. */
  rear: number;
  neck: number;
  headTilt: number;
  ears: number;
  tail: number;
  curl: number;
  lids: number;
  /** Raises one front paw. */
  paw: number;
  dig: number;
  page: number;
  front: number;
  hind: number;
}
const STAND: Pose = { lift: 0, rear: 0, neck: 0, headTilt: 0, ears: 0, tail: 0, curl: 0, lids: 0, paw: 0, dig: 0, page: 0, front: 0, hind: 0 };
const SIT: Partial<Pose> = { lift: -0.15, rear: 0.58, neck: 0.4, hind: 0.13, front: -0.08, curl: 0.24, tail: 0.5 };
const POSES: Record<Act, Partial<Pose>> = {
  stand: {},
  search: { lift: -0.05, rear: -0.2, neck: 0.62, dig: 1, tail: 0.12 },
  found: { page: 1, tail: 0.3, neck: -0.12 },
  sit: SIT,
  nothing: { ...SIT, neck: 0.62, ears: 0.75, lids: 0.3 },
  unsure: { headTilt: 0.42, paw: 1, neck: -0.05 },
  sleep: { lift: -0.17, neck: 0.62, curl: 0.42, tail: 0.25, lids: 1, ears: 0.35, front: 0.15, hind: 0.12 },
};
const KEYS = Object.keys(STAND) as (keyof Pose)[];

const HOPS = { start: 0.16, length: 0.4, heights: [0.26, 0.17, 0.09] };

const UP = new THREE.Vector3(0, 1, 0);
const { clamp, lerp, smoothstep } = THREE.MathUtils;

export class Raccoon {
  readonly root = new THREE.Group();
  speed = 0;
  /** Where it looks, in world space. Null lets it look around on its own. */
  lookAt: THREE.Vector3 | null = null;

  private readonly mixer: THREE.AnimationMixer;
  private readonly actions: Record<"idle" | "walk" | "run", THREE.AnimationAction>;
  private readonly bones: THREE.Bone[] = [];
  /** The pose of the clips alone. Our own movement is added on top of it, so it must be undone every frame. */
  private readonly clean = new Map<THREE.Bone, { position: THREE.Vector3; quaternion: THREE.Quaternion }>();
  private readonly pose: Pose = { ...STAND };
  private readonly velocity: Pose = { ...STAND };
  private readonly lids = { value: 0 };
  private readonly page = createPage();
  private readonly glance = { yaw: 0, pitch: 0, until: 0 };
  private readonly gaze = { yaw: 0, pitch: 0 };
  private act: Act = "stand";
  private actTime = 0;
  private time = 0;

  static async load(): Promise<Raccoon> {
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
    return new Raccoon(gltf.scene, gltf.animations);
  }

  private constructor(model: THREE.Group, clips: THREE.AnimationClip[]) {
    model.rotation.y = -Math.PI / 4;
    model.position.y = GROUND;
    this.root.add(model, this.page);
    model.traverse((node) => {
      if (node instanceof THREE.Bone) {
        this.bones[Number(node.name.replace("bone_", ""))] = node;
      } else if (node instanceof THREE.SkinnedMesh) {
        node.castShadow = true;
        node.frustumCulled = false;
        addEyelids(node.material as THREE.MeshStandardMaterial, this.lids);
      }
    });
    for (const bone of this.bones) this.clean.set(bone, { position: bone.position.clone(), quaternion: bone.quaternion.clone() });
    this.mixer = new THREE.AnimationMixer(model);
    const play = (name: string) => {
      const clip = THREE.AnimationClip.findByName(clips, name);
      if (!clip) throw new Error(`The raccoon model has no "${name}" clip.`);
      return this.mixer.clipAction(clip).play();
    };
    this.actions = { idle: play("idle"), walk: play("walk"), run: play("run") };
  }

  do(act: Act) {
    if (act === this.act) return;
    this.act = act;
    this.actTime = 0;
  }

  get doing(): Act {
    return this.act;
  }

  /** Jumps to the end of the current pose, for still pictures. */
  settle() {
    this.actTime = 10;
    for (let i = 0; i < 90; i++) this.update(1 / 30);
  }

  update(dt: number) {
    this.time += dt;
    this.actTime += dt;
    this.playClips(dt);
    const target = { ...STAND, ...(this.speed > 0.08 ? {} : POSES[this.act]) };
    for (const key of KEYS) this.spring(key, target[key], dt);

    this.root.updateMatrixWorld(true);
    const paws = LEGS.map(({ paw }) => this.bone(paw).getWorldPosition(new THREE.Vector3()));
    const pawTurns = LEGS.map(({ paw }) => this.bone(paw).getWorldQuaternion(new THREE.Quaternion()));
    this.moveBody();
    this.moveHead(dt);
    this.movePaws(paws, pawTurns);
    this.movePage();
    this.blink();
  }

  private playClips(dt: number) {
    const { idle, walk, run } = this.actions;
    const moving = smoothstep(this.speed, 0.02, 0.2);
    const running = smoothstep(this.speed, 0.7, 1.25);
    idle.setEffectiveWeight(1 - moving);
    walk.setEffectiveWeight(moving * (1 - running)).setEffectiveTimeScale(clamp(this.speed / WALK_SPEED, 0.5, 2.1));
    run.setEffectiveWeight(moving * running).setEffectiveTimeScale(clamp(this.speed / RUN_SPEED, 0.75, 1.5));

    for (const [bone, { position, quaternion }] of this.clean) {
      bone.position.copy(position);
      bone.quaternion.copy(quaternion);
    }
    this.mixer.update(dt);
    for (const [bone, { position, quaternion }] of this.clean) {
      position.copy(bone.position);
      quaternion.copy(bone.quaternion);
    }
  }

  private spring(key: keyof Pose, target: number, dt: number) {
    const stiffness = key === "lids" ? 60 : 85;
    const damping = key === "lids" ? 16 : 13;
    // Small steps keep the spring stable when a frame takes long.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const step = Math.min(left, 1 / 120);
      this.velocity[key] += ((target - this.pose[key]) * stiffness - this.velocity[key] * damping) * step;
      this.pose[key] += this.velocity[key] * step;
    }
  }

  private bone(index: number | undefined): THREE.Bone {
    const bone = this.bones[index ?? -1];
    if (!bone) throw new Error(`The raccoon model has no bone ${index}.`);
    return bone;
  }

  /** Turns a bone around an axis given in world space. */
  private turn(index: number, axis: THREE.Vector3, angle: number) {
    const bone = this.bone(index);
    const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
    const turn = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
    bone.updateMatrixWorld(true);
  }

  private get forward() {
    return new THREE.Vector3(0, 0, 1).applyQuaternion(this.root.quaternion);
  }

  private get left() {
    return new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.quaternion);
  }

  /** Height of the celebration jump right now. */
  private get hop(): number {
    if (this.act !== "found" || this.speed > 0.08) return 0;
    const t = (this.actTime - HOPS.start) / HOPS.length;
    const height = HOPS.heights[Math.floor(t)];
    return t < 0 ? -0.05 : height ? Math.sin((t % 1) * Math.PI) * height : 0;
  }

  private moveBody() {
    const { lift, rear, curl, tail, dig } = this.pose;
    const breath = Math.sin(this.time * (this.act === "sleep" ? 1.5 : 2.4)) * 0.004;
    this.bone(HIPS).position.y += lift + breath + this.hop + dig * Math.sin(this.time * 11) * 0.006;
    this.bone(HIPS).updateMatrixWorld(true);
    this.turn(HIPS, this.left, -rear);

    const isHappy = this.act === "found" && this.speed < 0.08;
    TAIL.forEach((bone, i) => {
      const wag = Math.sin(this.time * (isHappy ? 10 : 1.8) - i * 0.7) * (isHappy ? 0.16 : 0.045);
      this.turn(bone, UP, wag + curl * (i > 0 ? 1 : 0.4));
      if (i === 0) this.turn(bone, this.left, tail);
      this.keepAboveFloor(bone, TAIL[i + 1]);
    });
  }

  /** Lifts a part of the tail that would end below the floor. */
  private keepAboveFloor(index: number, next: number | undefined) {
    if (next === undefined) return;
    const start = this.bone(index).getWorldPosition(new THREE.Vector3());
    const end = this.bone(next).getWorldPosition(new THREE.Vector3());
    const lowest = Math.min(TAIL_RADIUS, start.y);
    if (end.y >= lowest) return;
    const now = end.clone().sub(start);
    const length = now.length();
    const flat = Math.hypot(now.x, now.z) || 1;
    const rise = clamp((lowest - start.y) / length, -1, 1);
    const wide = Math.sqrt(1 - rise * rise) / flat;
    const wanted = new THREE.Vector3(now.x * wide, rise, now.z * wide);
    const axis = new THREE.Vector3().crossVectors(now.normalize(), wanted).normalize();
    this.turn(index, axis, now.angleTo(wanted));
  }

  private moveHead(dt: number) {
    const { neck, headTilt, ears } = this.pose;
    const wanted = this.wantedGaze();
    const follow = 1 - Math.exp(-dt * 7);
    this.gaze.yaw += (wanted.yaw - this.gaze.yaw) * follow;
    this.gaze.pitch += (wanted.pitch - this.gaze.pitch) * follow;
    const sniff = this.act === "search" && this.speed < 0.08 ? Math.sin(this.time * 14) * 0.035 : 0;
    this.turn(NECK, this.left, neck * 0.55);
    this.turn(NECK, UP, this.gaze.yaw * 0.4);
    this.turn(HEAD, this.left, neck * 0.45 + this.gaze.pitch + sniff);
    this.turn(HEAD, UP, HEAD_TURN + this.gaze.yaw * 0.6);
    this.turn(HEAD, this.forward, -headTilt);
    const twitch = this.time % 5.3 < 0.12 ? 0.25 : 0;
    this.turn(EARS[0], this.forward, -ears - twitch);
    this.turn(EARS[1], this.forward, ears);
  }

  private wantedGaze(): { yaw: number; pitch: number } {
    if (this.act === "sleep" || (this.act === "search" && this.speed < 0.08)) {
      return { yaw: Math.sin(this.time * 1.9) * (this.act === "sleep" ? 0.02 : 0.3), pitch: 0 };
    }
    if (!this.lookAt) {
      if (this.time > this.glance.until) {
        this.glance.yaw = (Math.random() - 0.5) * (this.speed > 0.08 ? 0.5 : 1.3);
        this.glance.pitch = (Math.random() - 0.5) * 0.25;
        this.glance.until = this.time + 0.8 + Math.random() * 2;
      }
      return this.glance;
    }
    const head = this.bone(HEAD).getWorldPosition(new THREE.Vector3());
    const to = this.root.worldToLocal(this.lookAt.clone()).sub(this.root.worldToLocal(head));
    const yaw = Math.atan2(to.x, to.z);
    // It cannot look behind itself, so it gives up gently instead of snapping to the other side.
    const reach = 1 - smoothstep(Math.abs(yaw), 2.2, 2.9);
    return { yaw: clamp(yaw, -1.1, 1.1) * reach, pitch: clamp(-Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.45, 0.4) * reach };
  }

  /** Keeps the paws where they stood while the body above them moves. */
  private movePaws(paws: THREE.Vector3[], turns: THREE.Quaternion[]) {
    const { forward, left, pose, hop } = this;
    const isStill = this.speed > 0.2 && Math.abs(pose.lift) + Math.abs(pose.rear) < 0.005;
    if (isStill) return;
    LEGS.forEach(({ joints, paw, isFront }, i) => {
      const target = paws[i];
      const turn = turns[i];
      if (!target || !turn) return;
      target.addScaledVector(forward, isFront ? pose.front : pose.hind);
      target.y += Math.max(0, hop) * (isFront ? 1.05 : 0.85);
      if (isFront && pose.dig > 0.01) {
        const phase = this.time * 11 + (i === 0 ? 0 : Math.PI);
        target.addScaledVector(forward, pose.dig * (0.05 + 0.06 * Math.sin(phase)));
        target.y += pose.dig * 0.06 * Math.max(0, Math.cos(phase));
      }
      if (i === 0 && pose.paw > 0.01) {
        target.addScaledVector(forward, pose.paw * 0.09).addScaledVector(left, pose.paw * -0.02);
        target.y += pose.paw * (0.17 + Math.sin(this.time * 2.3) * 0.012);
      }
      this.reach(joints, paw, target);
      const bone = this.bone(paw);
      const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
      bone.quaternion.copy(parent.invert().multiply(turn));
      bone.updateMatrixWorld(true);
    });
  }

  /** Bends a leg until its paw arrives (cyclic coordinate descent). */
  private reach(joints: number[], paw: number, target: THREE.Vector3) {
    const joint = new THREE.Vector3();
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    for (let round = 0; round < 8; round++) {
      for (let i = joints.length - 1; i >= 0; i--) {
        const bone = this.bone(joints[i]);
        bone.getWorldPosition(joint);
        this.bone(paw).getWorldPosition(from);
        if (from.distanceToSquared(target) < 1e-6) return;
        from.sub(joint).normalize();
        to.subVectors(target, joint).normalize();
        turn.setFromUnitVectors(from, to);
        const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
        bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
        bone.updateMatrixWorld(true);
      }
    }
  }

  private movePage() {
    const amount = this.pose.page;
    this.page.visible = amount > 0.05;
    if (!this.page.visible) return;
    this.page.scale.setScalar(Math.max(0.01, amount));
    this.root.worldToLocal(this.bone(SNOUT).getWorldPosition(this.page.position));
    this.page.position.y -= 0.012;
    this.page.rotation.set(Math.sin(this.time * 5) * 0.08, this.gaze.yaw, Math.sin(this.time * 3.1) * 0.07);
  }

  private blink() {
    const phase = this.time % 4.1;
    const isBlinking = phase < 0.13 || (phase > 0.28 && phase < 0.38 && this.time % 12.3 < 4.1);
    this.lids.value = clamp(isBlinking ? 1 : this.pose.lids, 0, 1);
  }
}

/** The eyes are part of the painted skin, so the lids are painted over them where the skin was sculpted. */
function addEyelids(material: THREE.MeshStandardMaterial, lids: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lids = lids;
    shader.vertexShader = `varying vec3 vSculpted;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvSculpted = position;",
    );
    shader.fragmentShader = `uniform float lids;\nvarying vec3 vSculpted;\n${shader.fragmentShader}`.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      float eyeHeight = 9.0;
      vec3 toRight = vSculpted - vec3(0.3666, 0.160, 0.4029);
      vec3 toLeft = vSculpted - vec3(0.4322, 0.1885, 0.2859);
      if (length(toRight) < 0.043) eyeHeight = toRight.y / 0.036;
      if (length(toLeft) < 0.043) eyeHeight = toLeft.y / 0.036;
      float edge = 1.25 - lids * 2.0;
      if (eyeHeight < 8.0 && lids > 0.01 && eyeHeight > edge) {
        float rim = 1.0 - smoothstep(0.0, 0.16, eyeHeight - edge);
        diffuseColor.rgb = mix(vec3(0.034, 0.032, 0.036), vec3(0.20, 0.18, 0.17), rim);
      }`,
    );
  };
}

/** The evidence it carries in its mouth. */
function createPage(): THREE.Group {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 168;
  const ink = canvas.getContext("2d")!;
  ink.fillStyle = "#fbf8f0";
  ink.fillRect(0, 0, 128, 168);
  ink.fillStyle = "#4b5a54";
  for (let y = 24; y < 150; y += 14) ink.fillRect(16, y, 60 + ((y * 37) % 38), 4);
  ink.strokeStyle = "#c8372d";
  ink.lineWidth = 6;
  ink.beginPath();
  ink.ellipse(62, 82, 50, 17, -0.08, 0, Math.PI * 2);
  ink.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.26),
    new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  sheet.position.set(0, -0.12, 0.02);
  sheet.castShadow = true;
  const page = new THREE.Group();
  page.add(sheet);
  page.visible = false;
  return page;
}

export const damp = (from: number, to: number, speed: number, dt: number) => lerp(from, to, 1 - Math.exp(-speed * dt));

/** Brings an angle to its target the short way round. */
export function dampAngle(from: number, to: number, speed: number, dt: number): number {
  const difference = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + difference * (1 - Math.exp(-speed * dt));
}
