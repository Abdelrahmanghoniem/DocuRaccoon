import { excerpt, isConsumer } from "../files";
import { closest } from "../similar";
import type { Facts } from "../facts/types";
import type { CheckResult, ClaimOf, Snapshot } from "../types";
import { CONSISTENT, contradicted, inconclusive, UNREAD_SUBMODULE } from "./result";

const PLATFORM = /^(NODE|NPM|YARN|PNPM|VERCEL|NETLIFY|GITHUB|CI|AWS|DOCKER|COMPOSE|POSTGRES|MYSQL|PG|HTTPS?|NO|XDG|TURBO)_/;
// Too common to link a variable to a package.
const GENERIC_WORDS = new Set(
  "PUBLIC API KEY KEYS SECRET TOKEN URL URI HOST PORT NAME USER PASSWORD CLIENT SERVER APP BASE MODE DEBUG LOG LEVEL TIMEOUT LIMIT PATH FILE TYPE ENABLED DISABLED MAX MIN DEFAULT".split(" "),
);

/** A package that plausibly reads this variable itself, such as @clerk/nextjs for CLERK_SECRET_KEY. */
function likelyReader(name: string, facts: Facts): string | undefined {
  const words = name
    .replace(/^NEXT_PUBLIC_/, "")
    .split("_")
    .filter((word) => word.length > 2 && !GENERIC_WORDS.has(word))
    .map((word) => word.toLowerCase());
  const dependencies = facts.packages.flatMap((item) => [...item.dependencies.keys()]);
  return dependencies.find((dependency) => words.some((word) => dependency.replace(/[^a-z0-9]/gi, "").toLowerCase().includes(word)));
}

export function checkEnvironmentVariable({ name }: ClaimOf<"ENV_VAR">, facts: Facts, snapshot: Snapshot): CheckResult {
  if (facts.environmentReads.has(name)) return CONSISTENT;
  const searched = snapshot.files.filter((file) => isConsumer(file.path));
  // Schemas, containers and CI use the bare name, so any mention outside the docs counts as use.
  const mention = new RegExp(`\\b${name}\\b`);
  if (searched.some((file) => mention.test(file.content))) return CONSISTENT;

  const title = `${name} is never read`;
  const skipped = snapshot.skipped.filter((file) => isConsumer(file.path)).length;
  const absence = { kind: "ABSENCE", searchedFor: name, filesSearched: searched.length, filesSkipped: skipped } as const;
  const reader = likelyReader(name, facts);
  if (PLATFORM.test(name)) return inconclusive(title, "The runtime or hosting platform may use this variable.", [absence]);
  if (reader) return inconclusive(title, `The "${reader}" package may read this variable itself.`, [absence]);
  const sample = snapshot.files.find((file) => /(^|\/)\.env\.\w+$/.test(file.path) && mention.test(file.content));
  if (sample) return inconclusive(title, `${sample.path} lists it too, so a package may read this variable itself.`, [absence]);
  if (snapshot.submodules.length > 0) return inconclusive(title, UNREAD_SUBMODULE, [absence]);
  if (skipped > 0) return inconclusive(title, `${skipped} files could not be searched.`, [absence]);
  if (facts.computedEnvironmentRead) {
    return inconclusive(title, "Some variable names are computed at run time, so this one may be read indirectly.", [
      absence,
      excerpt(snapshot, facts.computedEnvironmentRead),
    ]);
  }
  const similar = closest(name, facts.environmentReads.keys());
  return contradicted(
    "MEDIUM",
    title,
    `Nothing in the repository's code or configuration uses ${name}.${similar ? ` The code reads ${similar}.` : ""}`,
    similar ? [absence, excerpt(snapshot, facts.environmentReads.get(similar)!)] : [absence],
  );
}
