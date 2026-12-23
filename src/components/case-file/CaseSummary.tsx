import type { getInvestigation } from "@/server/investigations/case-file";
import { proseCoverage } from "@/server/investigations/prose-coverage";
import { count } from "@/count";

export type Case = Awaited<ReturnType<typeof getInvestigation>>;

/** What was checked, by whom, and what was left out. */
export function CaseSummary({ investigation }: { investigation: Case }) {
  const { counts, docsRead, filesRead, filesSkipped } = investigation;
  const total = counts.contradicted + counts.inconclusive + counts.consistent + counts.dismissed;
  const { summary, gap } = proseCoverage(investigation);
  return (
    <div className="stack">
      <p>
        Rules checked {count(total, "claim")} in {count(docsRead ?? 0, "document")} against {count(filesRead ?? 0, "file")}.
        {filesSkipped ? ` ${count(filesSkipped, "file")} could not be read.` : ""}
      </p>
      <p>{summary}</p>
      {gap && <p className="panel">{gap} Investigate again later to continue where this case stopped.</p>}
    </div>
  );
}
