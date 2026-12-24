import type { Metadata } from "next";
import Link from "next/link";
import { ReviewFlow } from "@/components/review/ReviewFlow";
import { PageTransition } from "@/components/Transitions";
import { Topbar } from "@/components/Topbar";
import { DEMO_CASE, DEMO_SOURCE } from "@/demo/case";

export const metadata: Metadata = {
  title: "Try a review",
  description: "Go through the contradictions of a small sample shop, one question at a time.",
};

export default function DemoReviewPage() {
  return (
    <>
      <Topbar>
        <Link className="button button-small" href="/repositories">
          Investigate my repository
        </Link>
      </Topbar>
      <main id="main">
        <PageTransition>
          <div className="page" data-scene="dawn">
            <p className="muted">The sample shop. Your answers are not saved.</p>
            <ReviewFlow claims={DEMO_CASE.claims.filter(({ outcome }) => outcome === "CONTRADICTED")} source={DEMO_SOURCE} backTo="/demo" isPractice />
          </div>
        </PageTransition>
      </main>
    </>
  );
}
