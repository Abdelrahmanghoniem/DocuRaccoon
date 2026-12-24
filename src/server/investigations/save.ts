import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { Investigation } from "@/engine/investigate";
import type { Evidence } from "@/engine/types";
import type { Prisma } from "@/generated/prisma/client";
import { withOwner } from "../db/owner";
import { finishJob, type ClaimedJob } from "../jobs/queue";
import type { Reviewed } from "../ai/review";
import { dismissedProblems, problemKey } from "./dismissal";
import { sanitize } from "./redact";

export interface AiReview {
  /** All statements with related code, including those left off the shortlist. Null when looking for them failed. */
  found: number | null;
  statements: Reviewed[];
  model?: string;
}

/** Stores the results and ends the job in one transaction. Does nothing when another worker took the job over. */
export async function saveResults(job: ClaimedJob, { results, coverage }: Investigation, review?: AiReview): Promise<void> {
  const { ownerId, investigationId } = job;
  const claims: Prisma.ClaimCreateManyInput[] = [];
  /** Which problem each contradiction is about, by finding. */
  const problems = new Map<string, string>();
  const findings: Prisma.FindingCreateManyInput[] = [];
  const evidence: Prisma.EvidenceCreateManyInput[] = [];

  for (const { claim, outcome, finding } of [...results, ...(review?.statements ?? [])]) {
    const claimId = randomUUID();
    const { kind, path, startLine, endLine } = claim;
    const text = sanitize(claim.text);
    claims.push({ id: claimId, ownerId, investigationId, kind, outcome, path, startLine, endLine, text });
    if (!finding) continue;
    const findingId = randomUUID();
    const { verdict, severity } = finding;
    const explanation = sanitize(finding.explanation);
    findings.push({ id: findingId, ownerId, claimId, verdict, severity, title: sanitize(finding.title), explanation });
    const rows = finding.evidence.map(toRow);
    evidence.push(...rows.map((row) => ({ ownerId, findingId, ...row })));
    if (outcome !== "CONTRADICTED") continue;
    const excerpts = rows.map((row) => ("excerpt" in row ? row.excerpt : null));
    problems.set(findingId, problemKey({ kind, path, text, explanation, excerpts }));
  }

  const isPartial = review?.found === null || review?.statements.some(({ outcome }) => outcome === "NOT_REVIEWED");
  const hasAnswers = review?.statements.some(({ outcome }) => outcome !== "NOT_REVIEWED");
  await withOwner(ownerId, async (tx) => {
    if (!(await finishJob(tx, job))) return;
    const dismissed = await dismissedProblems(tx, ownerId, investigationId);
    const dismissedAt = (id: string) => dismissed.get(problems.get(id) ?? "");
    await tx.claim.createMany({ data: claims });
    await tx.finding.createMany({ data: findings.map((row) => ({ ...row, dismissedAt: dismissedAt(row.id!) })) });
    await tx.evidence.createMany({ data: evidence });
    await tx.investigation.update({
      where: { id: investigationId, ownerId },
      data: {
        status: isPartial ? "PARTIAL" : "SUCCEEDED",
        finishedAt: new Date(),
        statementsFound: review?.found,
        aiModel: hasAnswers ? review?.model : null,
        ...coverage,
      },
    });
  });
}

function toRow(item: Evidence) {
  if (item.kind === "ABSENCE") return { ...item, searchedFor: sanitize(item.searchedFor) };
  const excerpt = sanitize(item.excerpt);
  // Of the stored text, so it never becomes a fingerprint of a secret that was removed.
  return { ...item, excerpt, contentHash: createHash("sha256").update(excerpt).digest("hex") };
}
