import { checkClaim } from "../src/engine/checks/check";
import { extractClaims } from "../src/engine/claims/extract";
import { collectFacts } from "../src/engine/facts/collect";
import { investigate } from "../src/engine/investigate";
import type { Claim, ClaimKind, Snapshot } from "../src/engine/types";

/** What became of a planted lie: reported, left open, or taken for true. "unseen": the engine no longer reads it as a claim. */
export type Fate = "caught" | "unsure" | "believed" | "unseen";
export interface Planted {
  claim: Claim;
  /** The line of the docs after the lie was put in. */
  line: string;
  fate: Fate;
}

/** The words that carry the claim, and a false version of them. */
function lieAbout(claim: Claim): [string, string] {
  switch (claim.kind) {
    case "SCRIPT":
      return [claim.script, `${claim.script}-zq`];
    case "ENV_VAR":
      return [claim.name, `${claim.name}_ZQ`];
    case "API_ROUTE":
      // The last fixed word. One more segment could be a real address, served by a parameter such as :id, and so could another number.
      return [claim.route, claim.route.replace(/\/([a-z][\w.-]*)(?=(\/[^a-z/][^/]*)*\/?$)/i, "/$1-zq")];
    case "FILE_PATH":
      return [claim.written, claim.written.replace(/([^/]+?)(\.\w+)?\/?$/, "$1-zq$2")];
    case "VERSION":
      return [claim.version, "1"];
  }
}

/**
 * Makes each true statement of a repository's docs false, one at a time, and looks at what the engine says. This needs no
 * labels, so it works on any repository. It measures what is missed, never what is wrongly reported.
 */
export function plantLies(snapshot: Snapshot): Planted[] {
  const facts = collectFacts(snapshot);
  const wordsIn = new Map<string, Set<string>>();
  return investigate(snapshot).results.flatMap(({ claim, outcome }) => {
    if (outcome !== "CONSISTENT") return [];
    const file = snapshot.files.find(({ path }) => path === claim.path)!;
    // `npm start` and `npm test` are commands of npm itself. Their names cannot be misspelled into another script.
    if (claim.kind === "SCRIPT" && (claim.script === "start" || claim.script === "test")) return [];
    const lines = file.content.split("\n");
    const [truth, lie] = lieAbout(claim);
    const before = lines[claim.startLine - 1]!;
    const known = wordsIn.get(file.path) ?? new Set(extractClaims(file).map((item) => lieAbout(item)[0]));
    wordsIn.set(file.path, known);
    // The words can appear more than once, as in [README.md](README.md). The lie belongs where the engine reads the claim.
    let line = "";
    let planted: Claim | undefined;
    for (let at = before.indexOf(truth); at >= 0 && !planted; at = before.indexOf(truth, at + 1)) {
      line = before.slice(0, at) + lie + before.slice(at + truth.length);
      const changed = { path: file.path, content: lines.with(claim.startLine - 1, line).join("\n") };
      planted = extractClaims(changed).find((item) => item.kind === claim.kind && item.startLine === claim.startLine && !known.has(lieAbout(item)[0]));
    }
    if (!line) return [];
    const result = planted && checkClaim(planted, facts, snapshot).outcome;
    const fate: Fate = result === "CONTRADICTED" ? "caught" : result === "INCONCLUSIVE" ? "unsure" : result === "CONSISTENT" ? "believed" : "unseen";
    return [{ claim, line, fate }];
  });
}

export function tally(planted: Planted[]): Partial<Record<ClaimKind, Record<Fate, number>>> {
  const kinds: Partial<Record<ClaimKind, Record<Fate, number>>> = {};
  for (const { claim, fate } of planted) (kinds[claim.kind] ??= { caught: 0, unsure: 0, believed: 0, unseen: 0 })[fate]++;
  return kinds;
}
