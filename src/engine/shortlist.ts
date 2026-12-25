import { extractStatements } from "./claims/statements";
import { isDocumentation, isJournal, linesOf, unlessTooDeep } from "./files";
import type { Investigation } from "./investigate";
import { indexCode, MAX_LINE_LENGTH, type Snippet } from "./retrieval";
import type { Snapshot, Statement } from "./types";

/** A statement and the code most likely to confirm or refute it. */
export interface ReviewItem {
  claim: Statement;
  snippets: Snippet[];
}

// Free AI tiers are small. The best-matching statements are the ones an answer is most likely for.
const MAX_ITEMS = 24;
const SNIPPETS_PER_ITEM = 2;
const MAX_STATEMENTS = 1_500;

/**
 * Picks the statements worth asking about. `mask` hides secrets and must keep the number of lines. It sees whole files,
 * so a key that spans several lines is recognized even when a snippet holds only part of it.
 */
export function shortlist(snapshot: Snapshot, { results }: Investigation, mask: (text: string) => string) {
  const refuted = new Set(
    results.filter(({ outcome }) => outcome === "CONTRADICTED").map(({ claim }) => `${claim.path}:${claim.startLine}`),
  );
  const isRefuted = ({ path, startLine, endLine }: Statement) => {
    for (let line = startLine; line <= endLine; line++) if (refuted.has(`${path}:${line}`)) return true;
    return false;
  };
  const search = indexCode(snapshot.files);
  const candidates = snapshot.files
    .filter((file) => isDocumentation(file) && !isJournal(file))
    .flatMap((doc) => unlessTooDeep(() => extractStatements(doc)) ?? [])
    .slice(0, MAX_STATEMENTS)
    .filter((statement) => !isRefuted(statement))
    .map((claim) => ({ claim, ...search(`${claim.heading} ${claim.text}`, SNIPPETS_PER_ITEM) }))
    .filter(({ snippets }) => snippets.length > 0)
    .sort((a, b) => b.score - a.score);

  const masked = new Map<string, string[]>();
  const maskedLines = (path: string) => {
    // Cut after masking: half a secret would not be recognized.
    const known =
      masked.get(path) ??
      linesOf(mask(snapshot.files.find((file) => file.path === path)!.content)).map((line) => line.slice(0, MAX_LINE_LENGTH));
    masked.set(path, known);
    return known;
  };
  const items = candidates.slice(0, MAX_ITEMS).map(({ claim, snippets }): ReviewItem => ({
    claim: { ...claim, text: mask(claim.text), heading: mask(claim.heading).slice(0, MAX_LINE_LENGTH) },
    snippets: snippets.map(({ path, startLine, lines }) => ({
      path,
      startLine,
      lines: maskedLines(path).slice(startLine - 1, startLine - 1 + lines.length),
    })),
  }));
  return { found: candidates.length, items };
}
