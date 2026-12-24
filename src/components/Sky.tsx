const WIDTH = 1600;
const HEIGHT = 200;

interface Building {
  x: number;
  width: number;
  height: number;
}

/** A row of rooftops, always the same one, so the city stays put from page to page. */
function row(seed: number, lowest: number, range: number, alley: number): Building[] {
  const buildings: Building[] = [];
  for (let x = 0, i = seed; x < WIDTH; i++) {
    const width = 46 + ((i * 37) % 52);
    buildings.push({ x, width, height: lowest + ((i * 53) % range) });
    x += width + (i % 4 === 0 ? alley : 0);
  }
  return buildings;
}

const FAR = row(3, 70, 84, 14);
const NEAR = row(11, 26, 58, 0);
const LIT = NEAR.flatMap(({ x, width, height }, i) =>
  [0, 1, 2].flatMap((j) => ((i * 5 + j * 3) % 7 === 0 ? [{ x: x + 10 + ((j * 17) % (width - 22)), y: HEIGHT - height + 10 + j * 13 }] : [])),
);
const outline = (buildings: Building[]) => buildings.map(({ x, width, height }) => `M${x} ${HEIGHT}v-${height}h${width}v${height}z`).join("");
const [FAR_PATH, NEAR_PATH] = [outline(FAR), outline(NEAR)];

export type SceneName = "dusk" | "night" | "dawn";

/** The city behind a page's heading. Decoration: the time of day repeats what the page says in words. */
export function Sky({ scene }: { scene: SceneName }) {
  return (
    <div className="sky" data-sky={scene} aria-hidden="true">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice">
        <path className="sky-far" d={FAR_PATH} />
        <path className="sky-near" d={NEAR_PATH} />
        {LIT.map(({ x, y }) => (
          <rect key={`${x}-${y}`} className="sky-lit" x={x} y={y} width="5" height="7" />
        ))}
      </svg>
    </div>
  );
}
