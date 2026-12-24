import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { RuleCoverage } from "@/components/case-file/CaseSummary";
import type { CaseClaim } from "@/components/case-file/claim";
import { ClaimList } from "@/components/case-file/ClaimList";
import { Companion } from "@/components/raccoon/Companion";
import { RaccoonMood } from "@/components/raccoon/RaccoonMood";
import { DEMO_CASE, DEMO_SOURCE } from "@/demo/case";
import { isView, type View } from "@/server/investigations/case-file";

export const metadata: Metadata = {
  title: "A finished case",
  description: "Eight contradictions between the docs and the code of a small sample shop, each with its evidence.",
};

const OUTCOME_OF: Partial<Record<View, CaseClaim["outcome"]>> = {
  contradicted: "CONTRADICTED",
  inconclusive: "INCONCLUSIVE",
  consistent: "CONSISTENT",
  "not-reviewed": "NOT_REVIEWED",
};
const claimsIn = (view: View) => DEMO_CASE.claims.filter(({ outcome }) => outcome === OUTCOME_OF[view]);

/** A real result of the rule engine, open to everyone. It reads no database and needs no account. */
export default async function DemoPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const { view: requested } = await searchParams;
  const view = isView(requested) ? requested : "contradicted";
  const claims = claimsIn(view);
  const totals: Record<View, number> = {
    contradicted: claimsIn("contradicted").length,
    inconclusive: claimsIn("inconclusive").length,
    consistent: claimsIn("consistent").length,
    "not-reviewed": claimsIn("not-reviewed").length,
    dismissed: 0,
  };
  return (
    <div className="has-shelf">
      <RaccoonMood mood="found" line={`${totals.contradicted} in one README. A personal best.`} />
      <header className="topbar">
        <Brand />
        <Link className="button button-small" href="/repositories">
          Open your own case
        </Link>
      </header>
      <main className="page stack stack-wide" id="main">
        <header className="page-head">
          <div>
            <h1 className="case-title">The sample shop case</h1>
            <p>
              A small web shop we planted in our own repository, with a README that lies. The findings are what the rule
              engine reported, untouched. No AI took part.
            </p>
          </div>
        </header>
        <RuleCoverage
          claims={DEMO_CASE.claims.length}
          docsRead={DEMO_CASE.docsRead}
          filesRead={DEMO_CASE.filesRead}
          filesSkipped={DEMO_CASE.filesSkipped}
        />
        <ClaimList path="/demo" source={DEMO_SOURCE} totals={totals} view={view} result={{ claims, page: 1, pages: 1, total: claims.length }} />
      </main>
      <Companion />
    </div>
  );
}
