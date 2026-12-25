import { Mesh, Program, Renderer, Triangle } from "ogl";

/** Where the blobs are. Wide sections keep the left side free for text, narrow ones keep the text rows free. */
export type LiquidLayout = "hero" | "closing" | "auth";

/** x and y from -1 to 1 across the section, depth, and the radius as a share of half its shorter side. */
type Blob = readonly [x: number, y: number, z: number, radius: number];

const COUNT = 8;

/* The panel beside the form is only there on a wide screen. */
const AUTH: readonly Blob[] = [
  [0.92, 0.8, 0, 0.54],
  [0.55, 1.02, 0.1, 0.36],
  [1.04, 0.5, 0, 0.24],
  [0.92, -0.74, 0, 0.46],
  [0.76, -1.02, 0.1, 0.32],
  [0.3, 0.6, 0.2, 0.11],
  [1.02, -0.4, 0.1, 0.15],
  [-1.05, 0.55, 0, 0.2],
];

const LAYOUTS: Record<LiquidLayout, { wide: readonly Blob[]; narrow: readonly Blob[] }> = {
  hero: {
    wide: [
      [0.93, 0.78, 0, 0.5],
      [0.68, 1.0, 0.1, 0.36],
      [0.97, 0.1, -0.2, 0.26],
      [0.2, -0.92, 0, 0.32],
      [0.42, -1.06, 0.1, 0.4],
      [0.06, 0.74, 0.2, 0.13],
      [0.9, -0.82, 0.1, 0.24],
      [-0.04, -1.1, 0, 0.2],
    ],
    narrow: [
      [1.0, 0.02, 0, 0.32],
      [0.72, -0.1, 0.1, 0.2],
      [-0.95, -0.5, 0, 0.3],
      [-0.85, -0.97, 0, 0.42],
      [-0.25, -1.03, 0.1, 0.32],
      [0.9, -0.93, 0, 0.26],
      [1.12, 1.0, 0, 0.27],
      [0.98, -0.55, 0.1, 0.16],
    ],
  },
  closing: {
    wide: [
      [0.7, 0.15, 0, 0.72],
      [0.52, -0.6, 0.1, 0.5],
      [0.93, -0.55, 0, 0.62],
      [0.42, 0.5, 0.2, 0.18],
      [0.98, 0.85, 0, 0.4],
      [0.3, -1.0, 0, 0.32],
      [0.84, 0.7, 0.2, 0.3],
      [0.62, 1.15, 0, 0.3],
    ],
    narrow: [
      [1.02, 1.04, 0, 0.3],
      [0.6, 1.12, 0.1, 0.26],
      [-0.9, -1.08, 0, 0.3],
      [-0.4, -1.15, 0.1, 0.26],
      [0.95, -1.05, 0, 0.24],
      [1.2, 0.3, 0, 0.2],
      [-1.2, 0.9, 0, 0.2],
      [0.3, -1.2, 0, 0.2],
    ],
  },
  auth: { wide: AUTH, narrow: AUTH },
};

const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform vec2 uResolution;
uniform float uUnit;
uniform float uTime;
uniform vec4 uBlobs[${COUNT}];

const float MELT = 0.2;

float melt(float a, float b) {
  float h = max(MELT - abs(a - b), 0.0) / MELT;
  return min(a, b) - h * h * MELT * 0.25;
}

float shape(vec3 p) {
  vec3 q = p + 0.045 * sin(p.yzx * 4.2 + vec3(uTime * 0.5, uTime * 0.38, uTime * 0.44));
  float d = 10.0;
  for (int i = 0; i < ${COUNT}; i++) d = melt(d, length(q - uBlobs[i].xyz) - uBlobs[i].w);
  return d * 0.85;
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.006, -0.006);
  return normalize(e.xyy * shape(p + e.xyy) + e.yyx * shape(p + e.yyx) + e.yxy * shape(p + e.yxy) + e.xxx * shape(p + e.xxx));
}

/* Teal, cyan, blue, violet and back. Never red: that color belongs to a mismatch. */
vec3 ramp(float t) {
  t = fract(t) * 4.0;
  vec3 teal = vec3(0.02, 0.62, 0.60);
  vec3 cyan = vec3(0.16, 0.84, 0.96);
  vec3 blue = vec3(0.06, 0.26, 0.86);
  vec3 violet = vec3(0.40, 0.17, 0.86);
  if (t < 1.0) return mix(teal, cyan, smoothstep(0.0, 1.0, t));
  if (t < 2.0) return mix(cyan, blue, smoothstep(0.0, 1.0, t - 1.0));
  if (t < 3.0) return mix(blue, violet, smoothstep(0.0, 1.0, t - 2.0));
  return mix(violet, teal, smoothstep(0.0, 1.0, t - 3.0));
}

void main() {
  vec2 xy = (gl_FragCoord.xy - 0.5 * uResolution) / uUnit;

  /* Most of the section is empty, so leave it early. */
  float near = 10.0;
  for (int i = 0; i < ${COUNT}; i++) near = min(near, length(xy - uBlobs[i].xy) - uBlobs[i].w);
  if (near > 0.2) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 p = vec3(xy, 1.4);
  vec3 closest = p;
  float least = 10.0;
  for (int i = 0; i < 36; i++) {
    float d = shape(p);
    if (d < least) {
      least = d;
      closest = p;
    }
    if (d < 0.002 || p.z < -1.2) break;
    p.z -= d;
  }

  float pixel = 1.0 / uUnit;
  float alpha = 1.0 - smoothstep(0.002, 0.002 + pixel * 1.6, least);
  if (alpha <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 n = normalAt(closest);
  float facing = clamp(n.z, 0.0, 1.0);
  float rim = pow(1.0 - facing, 2.6);
  float flow = 0.42 * n.x - 0.34 * n.y + 0.22 * closest.x + 0.16 * sin(closest.y * 2.6 + uTime * 0.22);

  vec3 color = ramp(flow + 0.42);
  /* Folds of shadow, which make it look wet instead of flat. */
  color *= mix(0.26, 1.08, smoothstep(-0.75, 0.6, dot(n, normalize(vec3(-0.45, 0.7, 0.5)))));
  color += ramp(flow + 0.95) * rim * 0.75;

  vec3 halfway = normalize(vec3(-0.5, 0.75, 0.9) + vec3(0.0, 0.0, 1.0));
  float shine = max(dot(n, halfway), 0.0);
  color += vec3(0.85, 0.97, 1.0) * (0.75 * pow(shine, 70.0) + 0.2 * pow(shine, 10.0));

  gl_FragColor = vec4(min(color, 1.0) * alpha, alpha);
}`;

export interface LiquidScene {
  canvas: HTMLCanvasElement;
  resize(width: number, height: number): void;
  /** Draws one frame. The lean goes from -1 to 1 on both axes. */
  draw(seconds: number, leanX: number, leanY: number): void;
  destroy(): void;
}

/** False where there is no WebGL, or where the processor would have to do the work of the graphics card. */
function canDraw(): boolean {
  const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

export function createLiquidScene(layout: LiquidLayout): LiquidScene | null {
  if (!canDraw()) return null;

  const renderer = new Renderer({ alpha: true, premultipliedAlpha: true, depth: false, powerPreference: "low-power" });
  const { gl } = renderer;
  gl.clearColor(0, 0, 0, 0);

  // OGL takes a list in the shader only from a plain array.
  const blobs = Array.from({ length: COUNT }, () => new Float32Array(4));
  const resolution = new Float32Array(2);
  const uniforms = {
    uResolution: { value: resolution },
    uUnit: { value: 1 },
    uTime: { value: 0 },
    uBlobs: { value: blobs },
  };
  const geometry = new Triangle(gl);
  const program = new Program(gl, { vertex: VERTEX, fragment: FRAGMENT, uniforms, depthTest: false, depthWrite: false });
  const mesh = new Mesh(gl, { geometry, program });

  let halfWidth = 1;
  let halfHeight = 1;
  let places: readonly Blob[] = LAYOUTS[layout].wide;

  return {
    canvas: gl.canvas,

    resize(width, height) {
      // The same widths at which the stylesheet puts the parts of these sections under each other.
      const narrow = !window.matchMedia(layout === "closing" ? "(min-width: 48rem)" : "(min-width: 64rem)").matches;
      renderer.dpr = Math.min(window.devicePixelRatio, narrow ? 1.25 : 1.5);
      renderer.setSize(width, height);
      const unit = Math.min(width, height) / 2;
      halfWidth = width / 2 / unit;
      halfHeight = height / 2 / unit;
      places = LAYOUTS[layout][narrow ? "narrow" : "wide"];
      resolution[0] = gl.canvas.width;
      resolution[1] = gl.canvas.height;
      uniforms.uUnit.value = unit * renderer.dpr;
    },

    draw(seconds, leanX, leanY) {
      places.forEach(([x, y, z, radius], index) => {
        const phase = index * 2.4;
        const lean = 0.03 + 0.04 * (index % 3);
        blobs[index]?.set([
          x * halfWidth + 0.09 * Math.sin(seconds * 0.23 + phase) + leanX * lean,
          y * halfHeight + 0.1 * Math.cos(seconds * 0.19 + phase * 1.3) + leanY * lean,
          z + 0.06 * Math.sin(seconds * 0.17 + phase),
          radius * (1 + 0.05 * Math.sin(seconds * 0.31 + phase)),
        ]);
      });
      uniforms.uTime.value = seconds;
      renderer.render({ scene: mesh });
    },

    destroy() {
      geometry.remove();
      program.remove();
      gl.canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
