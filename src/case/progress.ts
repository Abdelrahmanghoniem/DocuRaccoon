import type { InvestigationStatus } from "@/generated/prisma/enums";

export type StepState = "waiting" | "investigating" | "completed" | "failed";

export const STEP_LABEL: Record<StepState, string> = {
  waiting: "Waiting",
  investigating: "Investigating",
  completed: "Completed",
  failed: "Failed",
};

export interface Step {
  title: string;
  detail: string;
  state: StepState;
}

export interface Run {
  status: InvestigationStatus;
  /** How often a worker has started on it, and whether it now waits to try again. */
  attempts: number;
  isWaitingToRetry: boolean;
}

/**
 * The three things the server can vouch for. It stores results once, at the end, so there is nothing to say about single
 * claims before that, and no percentage.
 */
export function stepsOf({ status, attempts, isWaitingToRetry }: Run): Step[] {
  const isDone = status === "SUCCEEDED" || status === "PARTIAL";
  const run: StepState = isDone ? "completed" : status === "FAILED" ? "failed" : status === "QUEUED" || isWaitingToRetry ? "waiting" : "investigating";
  return [
    { title: "Case opened", detail: "The newest commit is pinned. Everything is checked against it.", state: "completed" },
    { title: "Investigating", detail: runDetail(run, attempts, isWaitingToRetry), state: run },
    {
      title: "Results",
      detail: isDone ? "Every finding is ready to review." : status === "FAILED" ? "There are no results to show." : "Opens here by itself when the run ends.",
      state: isDone ? "completed" : status === "FAILED" ? "failed" : "waiting",
    },
  ];
}

function runDetail(state: StepState, attempts: number, isWaitingToRetry: boolean): string {
  if (isWaitingToRetry) return `Attempt ${attempts} was interrupted. The next one starts shortly.`;
  if (state === "waiting") return "In the queue. It starts in a moment.";
  if (state === "failed") return "It stopped before it could finish.";
  if (state === "completed") return "The docs were compared with the code.";
  return attempts > 1 ? `Attempt ${attempts}. Reading the docs and the code.` : "Reading the docs and the code.";
}
