import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawBoard, drawCode, drawDoorSign, drawFrame, drawReadme, drawWindow, toTexture } from "./office-drawings";

const COLOR = {
  wall: 0x23493d,
  panel: 0x1a382f,
  trim: 0x5a3c28,
  walnut: 0x6b452c,
  walnutDark: 0x4a2f1f,
  brass: 0xd9a63a,
  paper: 0xf6f1e4,
  iron: 0x2b3431,
  rug: 0x7d2f2a,
  rugEdge: 0xd9a63a,
  lampGreen: 0x1f7a52,
  cushion: 0xa8443a,
} as const;

const materials = new Map<string, THREE.MeshStandardMaterial>();
function material(color: keyof typeof COLOR, options: THREE.MeshStandardMaterialParameters = {}) {
  const key = color + JSON.stringify(options);
  const made = materials.get(key) ?? new THREE.MeshStandardMaterial({ color: COLOR[color], roughness: 0.75, ...options });
  materials.set(key, made);
  return made;
}

type Point = [x: number, y: number, z: number];

function box(size: Point, at: Point, color: keyof typeof COLOR, radius = 0.015): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 2, Math.min(radius, Math.min(...size) / 2.1)), material(color));
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cylinder(top: number, bottom: number, height: number, at: Point, color: keyof typeof COLOR, options = {}): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 28), material(color, options));
  mesh.position.set(...at);
  mesh.castShadow = true;
  return mesh;
}

/** A flat picture, such as a sheet of paper or a screen. */
function picture(width: number, height: number, texture: THREE.Texture, at: Point, glow = 0): THREE.Mesh {
  const surface = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 });
  if (glow) Object.assign(surface, { emissive: new THREE.Color(0xffffff), emissiveMap: texture, emissiveIntensity: glow });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), surface);
  mesh.position.set(...at);
  mesh.receiveShadow = true;
  return mesh;
}

function group(at: Point, ...children: THREE.Object3D[]): THREE.Group {
  const made = new THREE.Group();
  made.position.set(...at);
  if (children.length > 0) made.add(...children);
  return made;
}

const WALL_Z = -1.35;

/** Walls and floor from one end of the walk to the other. */
export function createRoom(from: number, to: number): THREE.Group {
  const width = to - from;
  const centre = (from + to) / 2;
  const plane = (height: number, color: keyof typeof COLOR) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material(color, { roughness: 0.95 }));
    mesh.receiveShadow = true;
    return mesh;
  };
  const wall = plane(6, "wall");
  wall.position.set(centre, 3, WALL_Z);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, 9), new THREE.MeshStandardMaterial({ map: floorTexture(width), roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(centre, 0, 2.5);
  floor.receiveShadow = true;
  const room = group([0, 0, 0], wall, floor);
  room.add(box([width, 0.62, 0.05], [centre, 0.31, WALL_Z + 0.03], "panel", 0.001));
  room.add(box([width, 0.05, 0.09], [centre, 0.64, WALL_Z + 0.05], "trim"), box([width, 0.1, 0.08], [centre, 0.05, WALL_Z + 0.06], "trim"));
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.5, 0.02), material("trim"), Math.ceil(width / 0.6));
  for (let i = 0; i < slats.count; i++) slats.setMatrixAt(i, new THREE.Matrix4().setPosition(from + i * 0.6, 0.36, WALL_Z + 0.06));
  slats.receiveShadow = true;
  room.add(slats);
  return room;
}

function floorTexture(width: number): THREE.CanvasTexture {
  const texture = toTexture(512, 512, (ink) => {
    for (let row = 0; row < 8; row++) {
      for (let board = -1; board < 3; board++) {
        const shade = 26 + ((row * 7 + board * 13) % 5) * 1.6;
        ink.fillStyle = `hsl(23 ${34 + ((row * 3 + board) % 3) * 3}% ${shade}%)`;
        ink.fillRect(board * 256 + (row % 2) * 128, row * 64, 254, 62);
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(width / 2.4, 9 / 2.4);
  return texture;
}

/** The way in, with the name on frosted glass. */
export function createDoor(x: number): THREE.Group {
  return group(
    [x, 0, WALL_Z + 0.06],
    box([1.12, 2.2, 0.06], [0, 1.1, 0], "trim"),
    box([0.96, 2.06, 0.07], [0, 1.03, 0.02], "walnut"),
    picture(0.7, 0.86, toTexture(420, 516, drawDoorSign), [0, 1.42, 0.062], 0.75),
    box([0.7, 0.6, 0.02], [0, 0.55, 0.06], "walnutDark"),
    cylinder(0.035, 0.035, 0.06, [0.38, 0.98, 0.09], "brass", { metalness: 0.7, roughness: 0.3 }),
  );
}

export function createWindow(x: number): THREE.Group {
  const pane = picture(1.1, 1.3, toTexture(440, 520, drawWindow), [0, 0, 0], 0.9);
  const bar = (size: Point, at: Point) => box(size, at, "trim", 0.005);
  return group([x, 1.75, WALL_Z + 0.05], pane, bar([1.2, 0.07, 0.08], [0, 0.66, 0]), bar([1.3, 0.08, 0.16], [0, -0.68, 0.04]), bar([0.07, 1.3, 0.08], [-0.57, 0, 0]), bar([0.07, 1.3, 0.08], [0.57, 0, 0]), bar([0.035, 1.3, 0.04], [0, 0, 0.01]), bar([1.1, 0.035, 0.04], [0, 0.05, 0.01]));
}

/** A desk buried in documentation, with a banker's lamp. */
export function createReadingDesk(x: number): THREE.Group {
  const desk = createTable(1.9, 0.72);
  for (const [index, height] of [9, 14, 6].entries()) {
    for (let i = 0; i < height; i++) {
      const sheet = box([0.3, 0.012, 0.38], [-0.72 + index * 0.36, 0.732 + i * 0.0125, 0.02], "paper", 0.003);
      sheet.rotation.y = Math.sin(i * 2.3 + index) * 0.12;
      desk.add(sheet);
    }
  }
  const readme = picture(0.36, 0.48, toTexture(360, 480, drawReadme), [0.42, 1.0, 0.1]);
  readme.rotation.x = -0.14;
  desk.add(readme, box([0.4, 0.03, 0.12], [0.42, 0.74, 0.12], "walnutDark"));
  const shade = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 6, 20), material("lampGreen", { emissive: 0x1f7a52, emissiveIntensity: 0.7, roughness: 0.25 }));
  shade.rotation.z = Math.PI / 2;
  shade.position.set(0.78, 1.16, 0.06);
  const light = new THREE.PointLight(0xffc978, 3.2, 4.2, 1.7);
  light.position.set(0.72, 1.05, 0.3);
  desk.add(shade, light, cylinder(0.013, 0.013, 0.42, [0.8, 0.94, 0], "brass", { metalness: 0.7, roughness: 0.3 }), cylinder(0.09, 0.1, 0.025, [0.8, 0.735, 0], "brass", { metalness: 0.7, roughness: 0.3 }));
  desk.position.set(x, 0, WALL_Z + 0.5);
  return desk;
}

function createTable(width: number, height: number): THREE.Group {
  const table = group([0, 0, 0], box([width, 0.05, 0.62], [0, height - 0.025, 0], "walnut"), box([width - 0.12, 0.12, 0.54], [0, height - 0.1, 0], "walnutDark"));
  for (const side of [-1, 1]) for (const depth of [-1, 1]) table.add(box([0.06, height - 0.05, 0.06], [side * (width / 2 - 0.08), (height - 0.05) / 2, depth * 0.24], "walnutDark"));
  return table;
}

/** Where the code is read. */
export function createCodeDesk(x: number): THREE.Group {
  const desk = createTable(1.7, 0.72);
  const light = new THREE.PointLight(0x7fe0c3, 3, 3.4, 1.8);
  light.position.set(-0.1, 1.2, 0.6);
  desk.add(
    box([1.02, 0.7, 0.1], [-0.1, 1.2, -0.05], "iron", 0.04),
    picture(0.92, 0.58, toTexture(736, 464, drawCode), [-0.1, 1.21, 0.004], 1),
    box([0.14, 0.16, 0.06], [-0.1, 0.8, -0.06], "iron"),
    box([0.4, 0.02, 0.2], [-0.1, 0.73, -0.02], "iron"),
    box([0.62, 0.03, 0.18], [-0.1, 0.735, 0.2], "iron"),
    cylinder(0.05, 0.045, 0.11, [0.6, 0.775, 0.12], "cushion"),
    light,
  );
  desk.position.set(x, 0, WALL_Z + 0.5);
  return desk;
}

/** The evidence board: what the docs say on one side, what the code says on the other. */
export function createBoard(x: number): THREE.Group {
  const texture = toTexture(1200, 780, drawBoard);
  const light = new THREE.SpotLight(0xffd694, 5, 5, 0.75, 0.7, 1.4);
  light.position.set(0, 2.9, 1.9);
  light.target.position.set(0, 1.5, 0);
  return group([x, 0, WALL_Z + 0.06], box([2.16, 1.44, 0.05], [0, 1.52, 0], "walnut"), picture(2.04, 1.326, texture, [0, 1.52, 0.03]), light, light.target);
}

/** Closed cases, and a bed for after work. */
export function createCornerWithBed(x: number): THREE.Group {
  const corner = group([x, 0, WALL_Z + 0.4]);
  for (let drawer = 0; drawer < 3; drawer++) {
    const y = 0.24 + drawer * 0.44;
    corner.add(box([0.62, 0.4, 0.03], [0.85, y, 0.29], "walnut"), box([0.16, 0.03, 0.03], [0.85, y + 0.04, 0.32], "brass"), box([0.2, 0.08, 0.01], [0.85, y + 0.13, 0.31], "paper"));
  }
  corner.add(box([0.7, 1.36, 0.56], [0.85, 0.68, 0], "walnutDark"));
  const bed = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 14, 40), material("cushion", { roughness: 1 }));
  bed.rotation.x = -Math.PI / 2;
  bed.scale.set(1.1, 0.85, 0.9);
  bed.position.set(-0.45, 0.09, 0.3);
  bed.castShadow = bed.receiveShadow = true;
  const mattress = cylinder(0.46, 0.46, 0.08, [-0.45, 0.04, 0.3], "paper", { roughness: 1 });
  mattress.scale.set(1.1, 1, 0.85);
  corner.add(bed, mattress);
  return corner;
}

export function createRug(x: number, width: number): THREE.Group {
  const flat = (w: number, d: number, y: number, color: keyof typeof COLOR) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material(color, { roughness: 1 }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
  };
  return group([x, 0, 0.45], flat(width, 1.25, 0.004, "rug"), flat(width - 0.14, 1.11, 0.006, "rugEdge"), flat(width - 0.18, 1.07, 0.008, "rug"));
}

export function createPictureFrame(x: number, y: number, seed: number): THREE.Group {
  const paint = (ink: CanvasRenderingContext2D) => drawFrame(ink, seed);
  return group([x, y, WALL_Z + 0.05], box([0.5, 0.62, 0.04], [0, 0, 0], "trim"), picture(0.42, 0.54, toTexture(210, 270, paint), [0, 0, 0.025]));
}

/** Materials are shared between props, so a new scene must not reuse the ones a disposed scene threw away. */
export const forgetMaterials = () => materials.clear();
