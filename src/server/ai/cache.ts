import "server-only";
import { createHash } from "node:crypto";
import { judgmentSchema, PROMPT_VERSION, type Judgment } from "@/engine/judgment";
import type { ReviewItem } from "@/engine/shortlist";
import { withOwner } from "../db/owner";

/** Line numbers are left out: code that only moved gets the same answer. */
export const cacheKey = (model: string, { claim, snippets }: ReviewItem): string =>
  createHash("sha256")
    .update(JSON.stringify([PROMPT_VERSION, model, claim.heading, claim.text, snippets.map(({ path, lines }) => [path, lines])]))
    .digest("hex");

export async function readCache(ownerId: string, keys: string[]): Promise<Map<string, Judgment>> {
  const rows = await withOwner(ownerId, (tx) => tx.aiVerdictCache.findMany({ where: { ownerId, key: { in: keys } } }));
  return new Map(
    rows.flatMap(({ key, judgment }) => {
      const parsed = judgmentSchema.safeParse(judgment);
      return parsed.success ? [[key, parsed.data] as const] : [];
    }),
  );
}

export async function writeCache(ownerId: string, entries: { key: string; judgment: Judgment }[]): Promise<void> {
  const data = entries.map((entry) => ({ ownerId, ...entry }));
  await withOwner(ownerId, (tx) => tx.aiVerdictCache.createMany({ data, skipDuplicates: true }));
}
