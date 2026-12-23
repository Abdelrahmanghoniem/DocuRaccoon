import { baseNameOf, excerpt } from "../files";
import { closest } from "../similar";
import type { Facts } from "../facts/types";
import type { CheckResult, ClaimOf, Snapshot } from "../types";
import { CONSISTENT, contradicted, inconclusive, UNREAD_SUBMODULE } from "./result";

export function checkScript({ script, mayBeBinary }: ClaimOf<"SCRIPT">, facts: Facts, snapshot: Snapshot): CheckResult {
  const { packages, unreadablePackages } = facts;
  if (packages.some((item) => item.scripts.has(script))) return CONSISTENT;
  // `npm start` runs server.js when no start script exists.
  if (script === "start" && snapshot.paths.includes("server.js")) return CONSISTENT;

  const title = `Script "${script}" does not exist`;
  const isIncomplete = unreadablePackages.length > 0 || snapshot.skipped.some(({ path }) => baseNameOf(path) === "package.json");
  if (packages.length === 0 || isIncomplete) {
    return inconclusive(title, "Not every package.json could be read, so the script may exist.");
  }
  if (snapshot.submodules.length > 0) return inconclusive(title, UNREAD_SUBMODULE);
  if (mayBeBinary && !script.includes(":")) {
    return inconclusive(title, "Yarn and Bun also run installed binaries, so this may be one.");
  }
  const locations = new Map(packages.flatMap((item) => [...item.scripts]));
  const similar = closest(script, locations.keys());
  return contradicted(
    "HIGH",
    title,
    `No package.json defines a "${script}" script.${similar ? ` The closest name is "${similar}".` : ""}`,
    [
      { kind: "ABSENCE", searchedFor: `script "${script}"`, filesSearched: packages.length, filesSkipped: 0 },
      ...(similar ? [excerpt(snapshot, locations.get(similar)!)] : []),
    ],
  );
}
