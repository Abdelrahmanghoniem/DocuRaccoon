import Link from "next/link";
import { QuestionReadme } from "@/components/home/QuestionReadme";
import { Sky } from "@/components/Sky";
import { LinkPending } from "@/components/LinkPending";
import { PageTransition } from "@/components/Transitions";
import { Topbar } from "@/components/Topbar";
import { DEMO_SOURCE } from "@/demo/case";
import { HOME_LINES } from "@/demo/home-lines";

export default function LandingPage() {
  return (
    <>
      <Topbar>
        <nav className="nav" aria-label="Main">
          <Link href="/demo">
            Sample case
            <LinkPending />
          </Link>
          <Link href="/cases">
            Your cases
            <LinkPending />
          </Link>
        </nav>
      </Topbar>
      <PageTransition>
        <main id="main" data-scene="dusk">
          <section className="hero">
            <Sky scene="dusk" />
            <div className="hero-inner">
              <div className="hero-text">
                <h1>Your docs are acting suspicious.</h1>
                <p>
                  DocuRaccoon investigates your repository for places where the documentation and the actual code disagree, and
                  shows you the exact lines.
                </p>
                <Link href="/repositories" className="button button-primary button-large">
                  Investigate my repository
                  <LinkPending />
                </Link>
                <p className="hero-note">You choose which repositories it may read. It never writes to them.</p>
              </div>
              <QuestionReadme lines={HOME_LINES} source={DEMO_SOURCE} />
            </div>
          </section>
        </main>
      </PageTransition>
      <footer className="footer">
        <p>Private code is never sent to an AI service.</p>
      </footer>
    </>
  );
}
