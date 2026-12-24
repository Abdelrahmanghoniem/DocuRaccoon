import type { Classification } from "@/case/classification";
import type { Totals } from "@/case/filter";
import { count } from "@/count";
import type { InvestigationStatus } from "@/generated/prisma/enums";

interface Row {
  status: InvestigationStatus;
  contradicted: number;
  dismissed: number;
}

/** A case in a few words. A number only when there are results: "0" next to a failed case would look like good news. */
export function summaryOf({ status, contradicted, dismissed }: Row): { label: string; result?: Classification; isActive?: boolean } {
  if (status === "QUEUED") return { label: "Queued", isActive: true };
  if (status === "RUNNING") return { label: "Investigating", isActive: true };
  if (status === "FAILED") return { label: "Failed" };
  const suffix = dismissed > 0 ? `, ${count(dismissed, "false alarm")}` : "";
  const found = count(contradicted, "contradiction");
  if (status === "PARTIAL") {
    return { label: `Partly reviewed, ${found} so far${suffix}`, result: contradicted > 0 ? "contradicted" : "inconclusive" };
  }
  return contradicted > 0 ? { label: `${found}${suffix}`, result: "contradicted" } : { label: `No contradictions${suffix}`, result: "consistent" };
}

/** What a finished case comes down to, without claiming more than was checked. */
export function verdictOn(totals: Totals): string {
  if (totals.contradicted > 0) return `${count(totals.contradicted, "contradiction")} between the docs and the code.`;
  if (totals.dismissed > 0) return "You called every contradiction in this case a false alarm.";
  if (totals.consistent + totals.inconclusive === 0) return "Nothing in the docs could be checked against the code.";
  return "Nothing that was checked disagrees with the code. That does not prove the rest of the docs right.";
}
