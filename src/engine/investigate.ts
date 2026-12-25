import { checkClaim } from "./checks/check";
import { inconclusive } from "./checks/result";
import { extractClaims } from "./claims/extract";
import { collectFacts } from "./facts/collect";
import { isDocumentation, isJournal, unlessTooDeep } from "./files";
import type { CheckResult, Claim, Snapshot } from "./types";

/** Stored with every investigation. Raise it when a change can alter results. */
export const ENGINE_VERSION = "5";

export interface Investigation {
  results: ({ claim: Claim } & CheckResult)[];
  coverage: { docsRead: number; filesRead: number; filesSkipped: number };
}

type Result = Investigation["results"][number];

const firstFolderOf = ({ claim }: Result) => (claim.kind === "FILE_PATH" ? /^(?!\.)[^/]+(?=\/)/.exec(claim.written)?.[0] : undefined);
const isLink = ({ claim }: Result) => claim.kind === "FILE_PATH" && claim.text.includes(`](${claim.written}`);

/**
 * One wrong path is a mistake. When a document names three or more files of one folder and none of them exists, it describes
 * another project. Links are different: they have to work where they stand.
 */
function doubtForeignFolders(results: Result[]): Result[] {
  const seen = new Map<string, { missing: number; found: number }>();
  const keyOf = (result: Result) => `${result.claim.path}\n${firstFolderOf(result)}`;
  for (const result of results) {
    if (firstFolderOf(result) === undefined || isLink(result)) continue;
    const count = seen.get(keyOf(result)) ?? { missing: 0, found: 0 };
    if (result.outcome === "CONTRADICTED") count.missing++;
    if (result.outcome === "CONSISTENT") count.found++;
    seen.set(keyOf(result), count);
  }
  return results.map((result) => {
    const count = seen.get(keyOf(result));
    if (result.outcome !== "CONTRADICTED" || isLink(result) || !count || count.missing < 3 || count.found > 0) return result;
    return { claim: result.claim, ...inconclusive(result.finding.title, "None of the files this document names in that folder exists here, so it may describe another project.") };
  });
}

/** Compares what the documentation says with what the code does. Pure: same snapshot, same result. */
export function investigate(snapshot: Snapshot): Investigation {
  const docs = snapshot.files.filter((file) => isDocumentation(file) && !isJournal(file));
  const facts = collectFacts(snapshot);
  const claims: Claim[] = [];
  const unreadDocs: string[] = [];
  for (const doc of docs) {
    const found = unlessTooDeep(() => extractClaims(doc));
    if (found) claims.push(...found);
    else unreadDocs.push(doc.path);
  }
  const unparsed = [...facts.unparsed, ...unreadDocs].map((path) => ({ path, reason: "could not be parsed" }));
  const searched = { ...snapshot, skipped: [...snapshot.skipped, ...unparsed] };
  return {
    results: doubtForeignFolders(claims.map((claim) => ({ claim, ...checkClaim(claim, facts, searched) }))),
    coverage: { docsRead: docs.length - unreadDocs.length, filesRead: snapshot.files.length, filesSkipped: searched.skipped.length },
  };
}
