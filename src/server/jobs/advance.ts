import "server-only";
import { runJob } from "../investigations/run";
import { claimJob } from "./queue";

const SWEEP_STARTS_FOR_MS = 25_000;

/** Runs the investigation if it is waiting or its worker died. Does nothing while another worker has it. */
export async function advanceInvestigation(ownerId: string, investigationId: string): Promise<void> {
  const job = await claimJob({ ownerId, investigationId });
  if (job) await runJob(job);
}

/** Picks up work that nobody is watching. Starts no new job late, so the last one can finish within the time limit. */
export async function sweepJobs(): Promise<number> {
  const deadline = Date.now() + SWEEP_STARTS_FOR_MS;
  let count = 0;
  while (Date.now() < deadline) {
    const job = await claimJob();
    if (!job) break;
    await runJob(job);
    count++;
  }
  return count;
}
