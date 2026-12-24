import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { investigate } from "../src/engine/investigate";
import { shortlist } from "../src/engine/shortlist";
import { redact } from "../src/server/investigations/redact";
import { loadSnapshot } from "./load";

/** A labelled statement: the start of its text, the file that settles it, and whether the two disagree. */
interface Label {
  text: string;
  code: string;
  contradicted: boolean;
}

const directory = fileURLToPath(new URL("./behavior", import.meta.url));

/** Repositories whose prose is partly wrong, with the review items the engine prepares for them. */
export const behaviorCases = readdirSync(directory).map((name) => {
  const snapshot = loadSnapshot(`${directory}/${name}/repo`);
  const { items } = shortlist(snapshot, investigate(snapshot), redact);
  const labels: Label[] = JSON.parse(readFileSync(`${directory}/${name}/expected.json`, "utf8"));
  return { name, items, labels: labels.map((label) => ({ ...label, item: items.find(({ claim }) => claim.text.startsWith(label.text)) })) };
});
