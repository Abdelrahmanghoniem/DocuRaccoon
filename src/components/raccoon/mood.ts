/** What the raccoon shows. Each mood stands for a fact the server reported, never for a guess. */
export type Mood = "idle" | "search" | "found" | "nothing" | "unsure" | "asleep";

type Counts = Record<"contradicted" | "inconclusive" | "consistent" | "not-reviewed" | "dismissed", number>;

interface CaseState {
  status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "PARTIAL" | "FAILED";
  counts: Counts;
  aiCounts: Counts;
}

/** The raccoon's reaction to a case, with the words that go with it. */
export function reactionTo({ status, counts, aiCounts }: CaseState): { mood: Mood; line: string } {
  if (status === "QUEUED" || status === "RUNNING") return { mood: "search", line: "Do not mind the mess. I have a system." };
  if (status === "FAILED") return { mood: "unsure", line: "Something interrupted me. That is all I know." };
  const sum = (outcome: keyof Counts) => counts[outcome] + aiCounts[outcome];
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
