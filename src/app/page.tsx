import Link from "next/link";
import { ROUND } from "@/accuracy/results";
import { AccuracySummary } from "@/components/accuracy/AccuracySummary";
import { Clash } from "@/components/home/Clash";
import { OneFinding } from "@/components/home/OneFinding";
import { QuestionReadme } from "@/components/home/QuestionReadme";
import { LinkPending } from "@/components/LinkPending";
import { Footer } from "@/components/site/Footer";
import { PublicHeader } from "@/components/site/PublicHeader";
import { Liquid } from "@/components/site/Liquid";
import { PageTransition } from "@/components/Transitions";
import { DEMO_CASE, DEMO_SOURCE } from "@/demo/case";
import { HOME_LINES } from "@/demo/home-lines";

const BROKEN_COMMAND = DEMO_CASE.claims.find(({ kind, outcome }) => kind === "SCRIPT" && outcome === "CONTRADICTED")!;

const STEPS = [
  ["Pick a project", "Connect GitHub and choose what it may read. It can look, but it can’t change anything."],
  ["It compares both sides", "It reads the guides sentence by sentence and looks up each one in the software itself."],
  ["You get a list to fix", "Every mismatch shows both sides, why it matters and how to put it right."],
] as const;

function Start() {
  return (
    <div className="actions">
      <Link href="/repositories" className="button button-primary button-large">
        Check my project
        <LinkPending />
      </Link>
      <Link href="/demo" className="button button-text button-large">
        See a finished example
        <LinkPending />
      </Link>
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      <PublicHeader />
      <PageTransition>
        <main id="main">
          <section className="hero has-liquid">
            <Liquid layout="hero" />
            <div className="hero-inner">
              <div className="hero-text">
                <h1>Do your instructions match your software?</h1>
                <p>
                  Software changes every week. The guides that explain it often don’t. DocuRaccoon compares the two and shows you every place where they
                  disagree.
                </p>
                <Start />
                <p className="hero-note">Free, for projects on GitHub.</p>
              </div>
              <Clash />
            </div>
          </section>

          <section className="band">
            <div className="band-inner">
              <div className="band-head">
                <h2>From your project to a list of fixes</h2>
              </div>
              <ol className="how">
                {STEPS.map(([title, text]) => (
                  <li key={title}>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="band band-surface">
            <div className="band-inner">
              <div className="band-head">
                <h2>One mistake, explained to whoever is reading</h2>
                <p>Each result starts in everyday words. The steps and the code are there for the people who need them.</p>
              </div>
              <OneFinding claim={BROKEN_COMMAND} source={DEMO_SOURCE} />
            </div>
          </section>

          <section className="band">
            <div className="band-inner">
              <div className="band-head">
                <h2>Try it on a real guide</h2>
                <p>These lines come from the guide of a small example shop. Pick one and see what the software says.</p>
              </div>
              <QuestionReadme lines={HOME_LINES} source={DEMO_SOURCE} />
              <Link href="/demo" className="home-link">
                Open the full example
                <LinkPending />
              </Link>
            </div>
          </section>

          <section className="band band-surface">
            <div className="band-inner">
              <div className="band-head">
                <h2>How often is it right?</h2>
                <p>We tested it on {ROUND.projects} real projects it had never seen, picked at random.</p>
              </div>
              <AccuracySummary />
              <Link href="/accuracy" className="home-link">
                When to trust it, and when to look twice
                <LinkPending />
              </Link>
            </div>
          </section>

          <section className="band">
            <div className="band-inner trust">
              <div>
                <h2>What happens to your code</h2>
                <ul className="ticks">
                  <li>It only reads the projects you choose, and never changes them.</li>
                  <li>It keeps the lines it quotes to you, not your files.</li>
                  <li>You can delete your account and everything in it at any time.</li>
                </ul>
              </div>
              <div>
                <h2>Where AI comes in</h2>
                <ul className="ticks">
                  <li>Commands, files, versions and addresses are checked by fixed rules, without AI.</li>
                  <li>For public projects, an AI also reads sentences that no rule can check. Its answers are marked as opinions.</li>
                  <li>Private code is never sent to an AI service.</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="closing has-liquid">
            <Liquid layout="closing" />
            <div className="band-inner">
              <h2>Find out before your next new colleague does.</h2>
              <Start />
            </div>
          </section>
        </main>
      </PageTransition>
      <Footer />
    </>
  );
}
