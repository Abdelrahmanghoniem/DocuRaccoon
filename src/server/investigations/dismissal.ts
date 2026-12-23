import "server-only";
import type { ClaimKind } from "@/generated/prisma/client";
import { withOwner, type Tx } from "../db/owner";
import { errors } from "../errors";

// Dismissing is about a problem, not about one row. So it holds for every case of the repository, later ones included,
// until the docs or the code change what is wrong. Line numbers are left out: text that only moved is the same problem.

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
  explanation: true,
  dismissedAt: true,
  claim: { select: { kind: true, path: true, text: true } },
  evidence: { select: { excerpt: true } },
} as const;

const keyOf = ({ claim, explanation, evidence }: { claim: Omit<Problem, "explanation" | "excerpts">; explanation: string; evidence: { excerpt: string | null }[] }) =>
  problemKey({ ...claim, explanation, excerpts: evidence.map(({ excerpt }) => excerpt) });

/** When each dismissed problem of this case's repository was dismissed, by problem key. */
export async function dismissedProblems(tx: Tx, ownerId: string, investigationId: string): Promise<Map<string, Date>> {
  const { repositoryId } = await tx.investigation.findFirstOrThrow({ where: { id: investigationId, ownerId } });
  const rows = await tx.finding.findMany({
    where: { ownerId, dismissedAt: { not: null }, claim: { investigation: { repositoryId } } },
    select: PROBLEM,
  });
  return new Map(rows.map((row) => [keyOf(row), row.dismissedAt!]));
}

/** Dismisses or restores a contradiction. Doing it twice is fine. */
export async function setDismissed(ownerId: string, findingId: string, isDismissed: boolean): Promise<void> {
  await withOwner(ownerId, async (tx) => {
    const finding = await tx.finding.findFirst({
      where: { id: findingId, ownerId, claim: { outcome: "CONTRADICTED" } },
      select: { ...PROBLEM, claim: { select: { ...PROBLEM.claim.select, investigation: { select: { repositoryId: true } } } } },
    });
    if (!finding) throw errors.notFound("Finding");
    const { kind, path, text, investigation } = finding.claim;
    const candidates = await tx.finding.findMany({
      where: { ownerId, claim: { outcome: "CONTRADICTED", kind, path, text, investigation: { repositoryId: investigation.repositoryId } } },
      select: PROBLEM,
    });
    const key = problemKey({ kind, path, text, explanation: finding.explanation, excerpts: finding.evidence.map(({ excerpt }) => excerpt) });
    const same = candidates.filter((row) => keyOf(row) === key && (row.dismissedAt !== null) !== isDismissed);
    await tx.finding.updateMany({
      where: { ownerId, id: { in: same.map(({ id }) => id) } },
      data: { dismissedAt: isDismissed ? new Date() : null },
    });
  });
}
