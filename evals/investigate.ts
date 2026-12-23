// Runs the rule engine on a local folder: npm run investigate -- ../some-repo [--all]
import { investigate } from "../src/engine/investigate";
import { loadSnapshot } from "./load";

const [directory, flag] = process.argv.slice(2);
if (!directory) throw new Error("Usage: npm run investigate -- <directory> [--all]");

const started = Date.now();
const { results, coverage } = investigate(loadSnapshot(directory));
const count = (outcome: string) => results.filter((result) => result.outcome === outcome).length;

for (const { claim, outcome, finding } of results) {
  if (!finding || (outcome !== "CONTRADICTED" && flag !== "--all")) continue;
  console.log(`\n${outcome} ${claim.kind} ${claim.path}:${claim.startLine}\n  ${claim.text}\n  ${finding.explanation}`);
}
console.log(
  `\n${results.length} claims in ${coverage.docsRead} docs: ${count("CONTRADICTED")} contradicted, ` +
    `${count("INCONCLUSIVE")} inconclusive, ${count("CONSISTENT")} consistent (${Date.now() - started} ms)`,
);
