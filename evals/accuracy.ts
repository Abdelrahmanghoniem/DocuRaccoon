// Tests the rules on real code: npm run accuracy -- ../some-repo [../another ...]
// Prints every contradiction for you to judge, then plants lies in the docs and counts how many are caught.
import { basename } from "node:path";
import { investigate } from "../src/engine/investigate";
import { loadSnapshot } from "./load";
import { plantLies, tally, type Planted } from "./plant";

const folders = process.argv.slice(2);
if (folders.length === 0) throw new Error("Usage: npm run accuracy -- <folder> [<folder> ...]");

const all: Planted[] = [];
for (const folder of folders) {
  const snapshot = loadSnapshot(folder);
  const { results } = investigate(snapshot);
  const reported = results.filter(({ outcome }) => outcome === "CONTRADICTED");
  console.log(`\n${basename(folder)}: ${results.length} claims, ${reported.length} reported as contradicted`);
  for (const { claim, finding } of reported) console.log(`  ? ${claim.path}:${claim.startLine}  ${claim.text.slice(0, 110)}\n    ${finding!.explanation}`);
  const planted = plantLies(snapshot);
  for (const { claim, line, fate } of planted) if (fate === "believed" || fate === "unseen") console.log(`  missed (${fate}) ${claim.path}:${claim.startLine}  ${line.trim().slice(0, 110)}`);
  all.push(...planted);
}

console.log("\nPlanted lies");
console.table(tally(all));
const caught = all.filter(({ fate }) => fate === "caught").length;
console.log(`${caught} of ${all.length} caught. Lines marked ? are for you to judge: open the file and see whether it is a real problem.`);
