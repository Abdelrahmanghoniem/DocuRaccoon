import type { Totals } from "@/case/filter";

/** What the raccoon shows. Each mood stands for a fact the server reported, never for a guess. */
export type Mood = "idle" | "search" | "found" | "nothing" | "unsure" | "asleep";

interface CaseState {
  status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "PARTIAL" | "FAILED";
  counts: Totals;
  aiCounts: Totals;
}

export interface Reaction {
  mood: Mood;
  /** What it says. Decoration only: the page says everything that matters. */
  line?: string;
}

/** The raccoon's reaction to a case, with the words that go with it. */
export function reactionTo({ status, counts, aiCounts }: CaseState): Required<Reaction> {
  if (status === "QUEUED") return { mood: "idle", line: "On my way." };
  if (status === "RUNNING") return { mood: "search", line: "Do not mind the mess. I have a system." };
  if (status === "FAILED") return { mood: "unsure", line: "This one got away from me." };
  const sum = (outcome: keyof Totals) => counts[outcome] + aiCounts[outcome];
  const contradicted = sum("contradicted");
  if (contradicted > 0) {
    return { mood: "found", line: contradicted === 1 ? "Got one. Look at this." : `Got ${contradicted}. Your docs have explaining to do.` };
  }
  if (sum("dismissed") > 0) return { mood: "idle", line: "All dismissed. You are the boss." };
  if (sum("consistent") + sum("inconclusive") === 0) return { mood: "unsure", line: "I found nothing I could check." };
  if (status === "PARTIAL" || sum("not-reviewed") > 0) return { mood: "unsure", line: "Nothing so far, but I have not seen everything." };
  if (sum("inconclusive") > sum("consistent")) return { mood: "unsure", line: "I could not prove much either way." };
  return { mood: "nothing", line: "Nothing. The docs check out. How dull." };
}
