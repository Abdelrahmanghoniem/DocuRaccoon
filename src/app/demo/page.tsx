import type { Metadata } from "next";
import Link from "next/link";
import { readQuery, selectClaims, outcomeOf, type Outcome } from "@/case/filter";
import { CaseExplorer } from "@/components/case/CaseExplorer";
import { Coverage } from "@/components/case/Coverage";
import { Masthead } from "@/components/Masthead";
import { LinkPending } from "@/components/LinkPending";
import { PageTransition } from "@/components/Transitions";
import { Topbar } from "@/components/Topbar";
import { DEMO_CASE, DEMO_SOURCE } from "@/demo/case";

const countOf = (outcome: Outcome) => DEMO_CASE.claims.filter((claim) => outcomeOf(claim) === outcome).length;
const TOTALS = {
  contradicted: countOf("contradicted"),
  inconclusive: countOf("inconclusive"),
  "not-reviewed": countOf("not-reviewed"),
  consistent: countOf("consistent"),
  dismissed: 0,
};

export const metadata: Metadata = {
  title: "A finished case",
  description: `${TOTALS.contradicted} contradictions between the docs and the code of a small sample shop, each with its evidence.`,
};

/** A real result of the rule engine, open to everyone. It reads no database and needs no account. */
export default async function DemoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const { view, filter } = readQuery(query, TOTALS);
  const claims = selectClaims(DEMO_CASE.claims, view, filter);
  return (
    <>
      <Topbar>
        <Link className="button button-small" href="/repositories">
          Investigate my repository
        </Link>
      </Topbar>
      <main id="main">
        <Masthead scene="dawn" raccoon={{ mood: "found", line: `${TOTALS.contradicted} in one README. A personal best.` }}>
          <p className="meta">
            <span className="status" data-status="SUCCEEDED">
              Sample case
            </span>
            <a
              className="mono"
              href={`https://github.com/${DEMO_SOURCE.fullName}/tree/${DEMO_SOURCE.commitSha}/${DEMO_SOURCE.folder}`}
              target="_blank"
              rel="noreferrer"
            >
              <span className="visually-hidden">Commit </span>
              {DEMO_SOURCE.commitSha.slice(0, 7)}
            </a>
          </p>
          <h1 className="case-title">The sample shop</h1>
          <p className="muted">A made-up shop with a README that lies. The findings are real, and no AI took part.</p>
          <div className="actions">
            <Link className="button" href="/demo/review">
              Review one by one
              <LinkPending />
            </Link>
          </div>
        </Masthead>
        <PageTransition>
          <div className="page">
            <CaseExplorer
              path="/demo"
              source={DEMO_SOURCE}
              totals={TOTALS}
              view={view}
              filter={filter}
              result={{ claims, page: 1, pages: 1, total: claims.length }}
              unanswered={TOTALS.contradicted}
              isPractice
              initialClaim={typeof query.claim === "string" ? query.claim : undefined}
            />
            <Coverage claims={DEMO_CASE.claims.length} docsRead={DEMO_CASE.docsRead} filesRead={DEMO_CASE.filesRead} filesSkipped={DEMO_CASE.filesSkipped} />
          </div>
        </PageTransition>
      </main>
    </>
  );
}
