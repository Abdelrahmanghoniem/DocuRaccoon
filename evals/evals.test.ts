import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { investigate } from "@/engine/investigate";
import { loadSnapshot } from "./load";
import { plantLies } from "./plant";

interface Expected {
  kind: string;
  path: string;
  line: number;
}

const casesDirectory = fileURLToPath(new URL("./cases", import.meta.url));
const key = (item: Expected) => `${item.path}:${item.line} ${item.kind}`;

const cases = readdirSync(casesDirectory).map((name) => {
  const snapshot = loadSnapshot(`${casesDirectory}/${name}/repo`);
  const expected: Expected[] = JSON.parse(readFileSync(`${casesDirectory}/${name}/expected.json`, "utf8"));
  const { results } = investigate(snapshot);
  const found = results
    .filter((result) => result.outcome === "CONTRADICTED")
    .map(({ claim }) => ({ kind: claim.kind, path: claim.path, line: claim.startLine }));
  return { name, snapshot, results, expected: expected.map(key), found: found.map(key) };
});

describe.each(cases)("$name", ({ expected, found, results, snapshot }) => {
  it("finds exactly the planted contradictions", () => {
    expect(found.sort()).toEqual(expected.sort());
  });

  it("only cites text that exists at the cited lines", () => {
    const excerpts = results.flatMap((result) => result.finding?.evidence ?? []).filter((e) => e.kind === "EXCERPT");
    for (const { path, startLine, endLine, excerpt } of excerpts) {
      const lines = snapshot.files.find((file) => file.path === path)!.content.split(/\r?\n/);
      expect(lines.slice(startLine - 1, endLine).join("\n")).toBe(excerpt);
    }
  });
});

it("reports precision and recall", () => {
  const total = (pick: (c: (typeof cases)[number]) => number) => cases.reduce((sum, c) => sum + pick(c), 0);
  const correct = total((c) => c.found.filter((item) => c.expected.includes(item)).length);
  const precision = correct / total((c) => c.found.length);
  const recall = correct / total((c) => c.expected.length);
  console.log(`precision ${precision.toFixed(2)}, recall ${recall.toFixed(2)}, ${cases.length} cases`);
  expect({ precision, recall }).toEqual({ precision: 1, recall: 1 });
});

// Every true statement is made false in turn. New rules must not start to believe such lies.
it.each(cases)("does not believe a lie planted in the docs of $name", ({ snapshot }) => {
  const planted = plantLies(snapshot);
  expect(planted.length).toBeGreaterThan(0);
  expect(planted.filter(({ fate }) => fate === "believed" || fate === "unseen").map(({ line }) => line)).toEqual([]);
});
