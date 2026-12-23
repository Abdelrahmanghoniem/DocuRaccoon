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
      <RuleCoverage claims={total} docsRead={docsRead ?? 0} filesRead={filesRead ?? 0} filesSkipped={filesSkipped ?? 0} />
      <p>{summary}</p>
      {gap && <p className="sheet">{gap} Investigate again later to continue where this case stopped.</p>}
    </div>
  );
}

interface Coverage {
  claims: number;
  docsRead: number;
  filesRead: number;
  filesSkipped: number;
}

export function RuleCoverage({ claims, docsRead, filesRead, filesSkipped }: Coverage) {
  return (
    <p>
      Rules checked {count(claims, "claim")} in {count(docsRead, "document")} against {count(filesRead, "file")}.
      {filesSkipped > 0 && ` ${count(filesSkipped, "file")} could not be read.`}
    </p>
  );
}
