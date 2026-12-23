import { checkClaim } from "./checks/check";
import { extractClaims } from "./claims/extract";
import { collectFacts } from "./facts/collect";
import { isDocumentation, unlessTooDeep } from "./files";
import type { CheckResult, Claim, Snapshot } from "./types";

/** Stored with every investigation. Raise it when a change can alter results. */
export const ENGINE_VERSION = "1";

export interface Investigation {
  results: ({ claim: Claim } & CheckResult)[];
  coverage: { docsRead: number; filesRead: number; filesSkipped: number };
}

/** Compares what the documentation says with what the code does. Pure: same snapshot, same result. */
export function investigate(snapshot: Snapshot): Investigation {
  const docs = snapshot.files.filter(isDocumentation);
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
    results: claims.map((claim) => ({ claim, ...checkClaim(claim, facts, searched) })),
    coverage: { docsRead: docs.length - unreadDocs.length, filesRead: snapshot.files.length, filesSkipped: searched.skipped.length },
  };
}
