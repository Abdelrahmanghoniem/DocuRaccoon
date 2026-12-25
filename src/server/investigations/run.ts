import "server-only";
import { investigate, type Investigation } from "@/engine/investigate";
import { shortlist } from "@/engine/shortlist";
import type { Snapshot } from "@/engine/types";
import { groq } from "../ai/groq";
import { reviewStatements } from "../ai/review";
import { withOwner } from "../db/owner";
import { AppError } from "../errors";
import { readRepository } from "../github/api";
import { withGitHub } from "../github/connection";
import { readSnapshot } from "../github/snapshot";
import { finishJob, MAX_ATTEMPTS, retryLater, type ClaimedJob } from "../jobs/queue";
import { redact } from "./redact";
import { finishCase, saveAnswered, saveRuleResults, type AiReview } from "./save";

const TEMPORARY = new Set(["GITHUB_UNAVAILABLE", "GITHUB_RATE_LIMITED"]);

/**
 * Runs a claimed job to its end, a retry or a failure. Never throws for a failed investigation. AI work stops at
 * `aiDeadline`, so there is always time left to save what the rules found.
 */
export async function runJob(job: ClaimedJob, aiDeadline: number): Promise<void> {
  if (job.attempts > MAX_ATTEMPTS) return fail(job, "The check was interrupted too many times.");
  try {
    await attempt(job, aiDeadline);
  } catch (error) {
    const isExpected = error instanceof AppError;
    if (!isExpected) console.error("Investigation attempt failed", { investigationId: job.investigationId, error });
    const canRetry = (!isExpected || TEMPORARY.has(error.code)) && job.attempts < MAX_ATTEMPTS;
    if (canRetry) await retryLater(job);
    else await fail(job, isExpected ? error.message : "Something went wrong during the check.");
  }
}

async function attempt(job: ClaimedJob, aiDeadline: number): Promise<void> {
  const { ownerId, investigationId } = job;
  const target = await withOwner(ownerId, async (tx) => {
    if (!(await tx.job.findFirst({ where: { id: job.id, leaseToken: job.leaseToken } }))) return null;
    await tx.investigation.updateMany({ where: { id: investigationId, ownerId, status: "QUEUED" }, data: { status: "RUNNING" } });
    return tx.investigation.findFirst({ where: { id: investigationId, ownerId }, include: { repository: true } });
  });
  // The repository was deleted, or another worker took over.
  if (!target) return;

  const { snapshot, isPrivate } = await withGitHub(ownerId, async (token) => {
    // Read again on every run: a repository may have been renamed or made private since the case was opened.
    const { fullName, defaultBranch, isPrivate, githubId } = await readRepository(token, target.repository.githubId);
    const where = { id: target.repositoryId, ownerId };
    await withOwner(ownerId, (tx) => tx.repository.updateMany({ where, data: { fullName, defaultBranch, isPrivate } }));
    return { snapshot: await readSnapshot(token, { fullName, defaultBranch, isPrivate, githubId }, target.commitSha), isPrivate };
  });
  const investigation = investigate(snapshot);
  // Rules take seconds and the AI can take minutes, so nobody waits for the AI to see what the rules found.
  if (!(await saveRuleResults(job, investigation))) return;
  // Private code never leaves for an AI service. Decided from what GitHub said a moment ago, not from our own copy.
  await finishCase(job, isPrivate ? undefined : await reviewProse(job, snapshot, investigation, aiDeadline));
}

/** Never throws: whatever goes wrong here, the results of the rules must still be saved. */
async function reviewProse(job: ClaimedJob, snapshot: Snapshot, investigation: Investigation, aiDeadline: number): Promise<AiReview> {
  const { ownerId } = job;
  try {
    const { found, items } = shortlist(snapshot, investigation, redact);
    const provider = groq();
    const model = provider?.model;
    const statements = await reviewStatements(ownerId, items, provider, aiDeadline, (answered) =>
      saveAnswered(job, { found, statements: answered, model }),
    );
    return { found, statements, model };
  } catch (error) {
    console.error("Prose review failed", { ownerId, error });
    return { found: null, statements: [] };
  }
}

async function fail(job: ClaimedJob, failureReason: string): Promise<void> {
  const { ownerId, investigationId } = job;
  await withOwner(ownerId, async (tx) => {
    if (!(await finishJob(tx, job))) return;
    const { docsRead } = await tx.investigation.findFirstOrThrow({ where: { id: investigationId, ownerId } });
    // What the rules found stays true when a later step fails.
    const outcome = docsRead === null ? { status: "FAILED" as const, failureReason } : { status: "PARTIAL" as const };
    await tx.investigation.update({ where: { id: investigationId, ownerId }, data: { ...outcome, finishedAt: new Date() } });
  });
}
