import "server-only";
import { runJob } from "../investigations/run";
import { claimJob } from "./queue";

const SWEEP_STARTS_FOR_MS = 100_000;
/** Routes may run for 300 seconds. The rest is for saving, and for a download that started late. */
const AI_WORK_ENDS_AFTER_MS = 200_000;

/** Take it when the request arrives, because the time limit counts from there. */
export const aiDeadlineFromNow = () => Date.now() + AI_WORK_ENDS_AFTER_MS;

/** Runs the investigation if it is waiting or its worker died. Does nothing while another worker has it. */
export async function advanceInvestigation(ownerId: string, investigationId: string, aiDeadline: number): Promise<void> {
  const job = await claimJob({ ownerId, investigationId });
  if (job) await runJob(job, aiDeadline);
}

/** Picks up work that nobody is watching. Starts no new job late, so the last one can finish within the time limit. */
export async function sweepJobs(): Promise<number> {
  const deadline = Date.now() + SWEEP_STARTS_FOR_MS;
  const aiDeadline = aiDeadlineFromNow();
  let count = 0;
  while (Date.now() < deadline) {
    const job = await claimJob();
    if (!job) break;
    await runJob(job, aiDeadline);
    count++;
  }
  return count;
}
