import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { Investigation } from "@/engine/investigate";
import type { Evidence } from "@/engine/types";
import type { Prisma } from "@/generated/prisma/client";
import { withOwner, type Tx } from "../db/owner";
import { finishJob, holdsJob, type ClaimedJob } from "../jobs/queue";
import type { Reviewed } from "../ai/review";
import { answeredProblems, problemKey } from "./answer";
import { sanitize } from "./redact";

export interface AiReview {
  /** All statements with related code, including those left off the shortlist. Null when looking for them failed. */
  found: number | null;
  statements: Reviewed[];
  model?: string;
}

/**
 * Stores what the rules found, so the user can start reading while the AI works. The case stays open. A second attempt
 * keeps what the first one stored, because the user may have answered it by now. False when another worker took over.
 */
export async function saveRuleResults(job: ClaimedJob, { results, coverage }: Investigation): Promise<boolean> {
  const { ownerId, investigationId } = job;
  return withOwner(ownerId, async (tx) => {
    if (!(await holdsJob(tx, job))) return false;
    const { docsRead } = await tx.investigation.findFirstOrThrow({ where: { id: investigationId, ownerId } });
    if (docsRead !== null) return true;
    await insert(tx, job, results);
    await tx.investigation.update({ where: { id: investigationId, ownerId }, data: coverage });
    return true;
  });
}

/** Where a statement stands. An investigation reads one commit, so this never changes between its attempts. */
const placeOf = ({ path, startLine, endLine, text }: Pick<Prisma.ClaimCreateManyInput, "path" | "startLine" | "endLine" | "text">) =>
  JSON.stringify([path, startLine, endLine, text]);

/** Leaves out what an earlier batch or attempt has stored: the user may have answered it by now. */
async function notStored(tx: Tx, { ownerId, investigationId }: ClaimedJob, statements: Reviewed[]) {
  const stored = await tx.claim.findMany({
    where: { ownerId, investigationId, kind: "BEHAVIOR" },
    select: { path: true, startLine: true, endLine: true, text: true },
  });
  const places = new Set(stored.map(placeOf));
  const open = statements.filter(({ claim }) => !places.has(placeOf({ ...claim, text: sanitize(claim.text) })));
  return { open, hasStored: stored.length > 0 };
}

/** Stores what the AI has answered so far. The case stays open. Does nothing when another worker took the job over. */
export async function saveAnswered(job: ClaimedJob, { found, statements, model }: AiReview): Promise<void> {
  const { ownerId, investigationId } = job;
  await withOwner(ownerId, async (tx) => {
    if (!(await holdsJob(tx, job))) return;
    await insert(tx, job, (await notStored(tx, job, statements)).open);
    await tx.investigation.update({ where: { id: investigationId, ownerId }, data: { statementsFound: found, aiModel: model } });
  });
}

/** Adds the rest of what the AI found and ends the job in one transaction. Does nothing when another worker took over. */
export async function finishCase(job: ClaimedJob, review?: AiReview): Promise<void> {
  const { ownerId, investigationId } = job;
  await withOwner(ownerId, async (tx) => {
    if (!(await finishJob(tx, job))) return;
    const { open, hasStored } = await notStored(tx, job, review?.statements ?? []);
    await insert(tx, job, open);
    const isPartial = review?.found === null || open.some(({ outcome }) => outcome === "NOT_REVIEWED");
    const hasAnswers = hasStored || open.some(({ outcome }) => outcome !== "NOT_REVIEWED");
    await tx.investigation.update({
      where: { id: investigationId, ownerId },
      data: {
        status: isPartial ? "PARTIAL" : "SUCCEEDED",
        finishedAt: new Date(),
        // Undefined leaves what an earlier batch has stored.
        statementsFound: review?.found ?? undefined,
        aiModel: hasAnswers ? review?.model : null,
      },
    });
  });
}

async function insert(tx: Tx, { ownerId, investigationId }: ClaimedJob, results: (Investigation["results"][number] | Reviewed)[]): Promise<void> {
  const claims: Prisma.ClaimCreateManyInput[] = [];
  /** Which problem each contradiction is about, by claim. */
  const problems = new Map<string, string>();
  const findings: Prisma.FindingCreateManyInput[] = [];
  const evidence: Prisma.EvidenceCreateManyInput[] = [];

  for (const { claim, outcome, finding } of results) {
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
    problems.set(claimId, problemKey({ kind, path, text, explanation, excerpts }));
  }

  const answered = await answeredProblems(tx, ownerId, investigationId);
  await tx.claim.createMany({ data: claims.map((row) => ({ ...row, ...answered.get(problems.get(row.id!) ?? "") })) });
  await tx.finding.createMany({ data: findings });
  await tx.evidence.createMany({ data: evidence });
}

function toRow(item: Evidence) {
  if (item.kind === "ABSENCE") return { ...item, searchedFor: sanitize(item.searchedFor) };
  const excerpt = sanitize(item.excerpt);
  // Of the stored text, so it never becomes a fingerprint of a secret that was removed.
  return { ...item, excerpt, contentHash: createHash("sha256").update(excerpt).digest("hex") };
}
