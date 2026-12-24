import "server-only";
import { scoreOf } from "@/case/score";
import { withOwner } from "../db/owner";

const NEWEST = 2_000;

/** How often the user agreed with the results, over all their cases. The same claim in several cases counts once. */
export async function getScore(ownerId: string) {
  const rows = await withOwner(ownerId, (tx) =>
    tx.claim.findMany({
      where: { ownerId, answer: { not: null }, outcome: { in: ["CONTRADICTED", "CONSISTENT"] } },
      orderBy: [{ answeredAt: "desc" }, { id: "asc" }],
      take: NEWEST,
      select: { kind: true, outcome: true, answer: true, path: true, text: true, investigation: { select: { repositoryId: true } } },
    }),
  );
  const newest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const key = JSON.stringify([row.investigation.repositoryId, row.kind, row.path, row.text, row.outcome]);
    if (!newest.has(key)) newest.set(key, row);
  }
  return scoreOf([...newest.values()]);
}
