import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "../db/client";
import type { Tx } from "../db/owner";

export const MAX_ATTEMPTS = 3;
/** Longer than any route's maxDuration, so a lease never ends while its worker can still be running. */
const LEASE_SECONDS = 330;
const RETRY_SECONDS = 15;

export interface ClaimedJob {
  id: string;
  ownerId: string;
  investigationId: string;
  leaseToken: string;
  /** Counted when claimed, so a worker that is killed still uses one up. */
  attempts: number;
}

/**
 * Takes one available job, or none. Requests pass the signed-in owner and their investigation; only the sweep may omit
 * them and take anyone's.
 */
export async function claimJob(only?: { ownerId: string; investigationId: string }): Promise<ClaimedJob | undefined> {
  const [ownerId, investigationId] = [only?.ownerId ?? null, only?.investigationId ?? null];
  const [job] = await db().$queryRaw<ClaimedJob[]>`
    UPDATE "Job"
    SET "leaseToken" = ${randomUUID()}, "attempts" = "attempts" + 1,
        "availableAt" = now() + make_interval(secs => ${LEASE_SECONDS}::int)
    WHERE "id" = (
      SELECT "id" FROM "Job"
      WHERE "availableAt" <= now()
        AND (${ownerId}::text IS NULL OR ("ownerId" = ${ownerId}::text AND "investigationId" = ${investigationId}::text))
      ORDER BY "availableAt" LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    RETURNING "id", "ownerId", "investigationId", "leaseToken", "attempts"`;
  return job;
}

export const createJob = (tx: Tx, ownerId: string, investigationId: string) =>
  tx.job.create({ data: { ownerId, investigationId, availableAt: new Date(0) } });

/** Ends the job inside the transaction that stores its outcome. False when another worker has taken over. */
export async function finishJob(tx: Tx, { id, leaseToken }: ClaimedJob): Promise<boolean> {
  return (await tx.job.deleteMany({ where: { id, leaseToken } })).count === 1;
}

/** Whether this worker still has the job. Keeps others from taking it until the transaction ends. */
export async function holdsJob(tx: Tx, { id, leaseToken }: ClaimedJob): Promise<boolean> {
  return (await tx.job.updateMany({ where: { id, leaseToken }, data: { leaseToken } })).count === 1;
}

export async function retryLater({ id, leaseToken, attempts }: ClaimedJob): Promise<void> {
  await db().$executeRaw`
    UPDATE "Job" SET "leaseToken" = NULL, "availableAt" = now() + make_interval(secs => ${RETRY_SECONDS * attempts}::int)
    WHERE "id" = ${id} AND "leaseToken" = ${leaseToken}`;
}
