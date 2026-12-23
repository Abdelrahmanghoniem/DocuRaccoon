import { count } from "@/count";
import type { getInvestigation } from "./case-file";

type Case = Awaited<ReturnType<typeof getInvestigation>>;

/** What the AI looked at and what it did not. The case page and the report say the same. */
export function proseCoverage({ status, aiCounts, aiModel, statementsFound, repository }: Case): { summary: string; gap?: string } {
  if (repository.isPrivate && statementsFound === null) {
    return { summary: "This repository is private, so nothing was sent to an AI service and prose was not checked." };
  }
  if (statementsFound === null) {
    return { summary: status === "PARTIAL" ? "Prose could not be reviewed this time. Only rules were used." : "Prose was not checked in this case." };
  }
  if (statementsFound === 0) return { summary: "No statements in prose had related code to compare with." };
  const notReviewed = aiCounts["not-reviewed"];
  const reviewed = aiCounts.contradicted + aiCounts.inconclusive + aiCounts.consistent + aiCounts.dismissed;
  const shortlisted = reviewed + notReviewed;
  const parts = [`AI reviewed ${reviewed} of ${count(statementsFound, "statement")} in prose.`];
  if (aiModel) parts.push(`Model: ${aiModel}.`);
  if (statementsFound > shortlisted) parts.push(`Only the ${shortlisted} most checkable are considered per case.`);
  return {
    summary: parts.join(" "),
    gap:
      notReviewed > 0
        ? `${count(notReviewed, "statement")} on the shortlist ${notReviewed === 1 ? "was" : "were"} not reviewed. The free AI plan covers only a few at a time, and sometimes the service does not answer.`
        : undefined,
  };
}
