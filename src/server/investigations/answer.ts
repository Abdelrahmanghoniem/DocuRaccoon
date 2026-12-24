import "server-only";
import type { Answer, ClaimKind } from "@/generated/prisma/client";
import { withOwner, type Tx } from "../db/owner";
import { errors } from "../errors";

// An answer about a contradiction is about the problem, not about one row. So it holds for every case of the repository,
// later ones included, until the docs or the code change what is wrong. Line numbers are left out: text that only moved
// is the same problem. Other claims name no problem that could be recognized later, so their answer stays in their case.

interface Problem {
  kind: ClaimKind;
  path: string;
  text: string;
  explanation: string;
  excerpts: (string | null | undefined)[];
}

/** Rules explain the same problem in the same words. The AI does not, so its findings go by the code they cite. */
export const problemKey = ({ kind, path, text, explanation, excerpts }: Problem) =>
  JSON.stringify([kind, path, text, kind === "BEHAVIOR" ? [...excerpts].sort() : explanation]);

const PROBLEM = {
  id: true,
  kind: true,
  path: true,
  text: true,
  answer: true,
  answeredAt: true,
  finding: { select: { explanation: true, evidence: { select: { excerpt: true } } } },
} as const;

type Row = Pick<Problem, "kind" | "path" | "text"> & { finding: { explanation: string; evidence: { excerpt: string | null }[] } | null };
const keyOf = ({ kind, path, text, finding }: Row) =>
  problemKey({ kind, path, text, explanation: finding?.explanation ?? "", excerpts: finding?.evidence.map(({ excerpt }) => excerpt) ?? [] });

/** What the user said about the contradictions of this case's repository, by problem key. */
export async function answeredProblems(tx: Tx, ownerId: string, investigationId: string) {
  const { repositoryId } = await tx.investigation.findFirstOrThrow({ where: { id: investigationId, ownerId } });
  const rows = await tx.claim.findMany({
    where: { ownerId, outcome: "CONTRADICTED", answer: { not: null }, investigation: { repositoryId } },
    select: PROBLEM,
  });
  return new Map(rows.map((row) => [keyOf(row), { answer: row.answer, answeredAt: row.answeredAt }]));
}

/** Stores what the user says about a claim, or takes it back. Doing it twice is fine. */
export async function setAnswer(ownerId: string, claimId: string, answer: Answer | null): Promise<void> {
  await withOwner(ownerId, async (tx) => {
    const claim = await tx.claim.findFirst({
      where: { id: claimId, ownerId },
      select: { ...PROBLEM, outcome: true, investigation: { select: { repositoryId: true } } },
    });
    if (!claim) throw errors.notFound("Claim");
    const ids = [claim.id];
    if (claim.outcome === "CONTRADICTED") {
      const { kind, path, text, investigation } = claim;
      const candidates = await tx.claim.findMany({
        where: { ownerId, outcome: "CONTRADICTED", kind, path, text, investigation: { repositoryId: investigation.repositoryId } },
        select: PROBLEM,
      });
      const key = keyOf(claim);
      ids.push(...candidates.filter((row) => keyOf(row) === key).map(({ id }) => id));
    }
    await tx.claim.updateMany({ where: { ownerId, id: { in: ids } }, data: { answer, answeredAt: answer && new Date() } });
  });
}
