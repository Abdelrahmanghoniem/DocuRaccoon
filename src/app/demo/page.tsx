import type { Metadata } from "next";
import { readQuery, selectClaims, outcomeOf, type Outcome } from "@/case/filter";
import { CaseExplorer } from "@/components/case/CaseExplorer";
import { Coverage } from "@/components/case/Coverage";
import { Footer } from "@/components/site/Footer";
import { PageHead } from "@/components/site/PageHead";
import { PublicHeader } from "@/components/site/PublicHeader";
import { PageTransition } from "@/components/Transitions";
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
  title: "A finished example",
  description: `${TOTALS.contradicted} mismatches between the docs and the code of a small example shop, each with both sides.`,
};

/** A real result of the rule engine, open to everyone. It reads no database and needs no account. */
export default async function DemoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const { view, filter } = readQuery(query, TOTALS);
  const claims = selectClaims(DEMO_CASE.claims, view, filter);
  return (
    <>
      <PublicHeader />
      <main id="main">
        <PageHead>
          <p className="meta">
            <span className="status" data-status="SUCCEEDED">
              Finished example
            </span>
            <a
              className="mono"
              href={`https://github.com/${DEMO_SOURCE.fullName}/tree/${DEMO_SOURCE.commitSha}/${DEMO_SOURCE.folder}`}
              target="_blank"
              rel="noreferrer"
            >
              Version{" "}
              {DEMO_SOURCE.commitSha.slice(0, 7)}
            </a>
          </p>
          <h1 className="case-title">A small shop with an outdated guide</h1>
          <p className="muted">We made up the shop. The results are what our rules really found in it, and no AI took part.</p>
        </PageHead>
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
              toFix={[]}
              isPractice
              initialClaim={typeof query.claim === "string" ? query.claim : undefined}
            />
            <Coverage claims={DEMO_CASE.claims.length} docsRead={DEMO_CASE.docsRead} filesRead={DEMO_CASE.filesRead} filesSkipped={DEMO_CASE.filesSkipped} />
          </div>
        </PageTransition>
      </main>
      <Footer />
    </>
  );
}
