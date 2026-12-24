import Image from "next/image";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { Office } from "@/components/raccoon/Office";
import type { Mood } from "@/components/raccoon/mood";
import { DEMO_CASE } from "@/demo/case";

const contradictions = DEMO_CASE.claims.filter(({ outcome }) => outcome === "CONTRADICTED").length;

export default function LandingPage() {
  return (
    <div className="home">
      <header className="topbar">
        <Brand />
        <Link className="button button-small" href="/cases">
          Your cases
        </Link>
      </header>
      <Office stops="stops" />
      <main className="stops" id="main">
        <div id="stops">
          <section className="stop">
            <div className="hero">
              <h1>Your docs are acting suspicious.</h1>
              <p>
                DocuRaccoon reads your documentation, checks it against your code, and shows you the exact lines that
                disagree.
              </p>
              <div className="actions">
                <Link href="/repositories" className="button button-primary">
                  Open a case
                </Link>
                <Link href="/demo" className="button">
                  See a finished case
                </Link>
              </div>
            </div>
            <Still mood="idle" />
          </section>

          <section className="stop">
            <div className="sheet">
              <h2>First, the witness</h2>
              <p>
                Your README makes claims: scripts to run, routes to call, variables to set. The raccoon writes down every
                one that can be checked.
              </p>
              <figure className="excerpt">
                <figcaption>
                  <strong>The docs say</strong>
                </figcaption>
                <pre>
                  <code>npm run db:migrate</code>
                </pre>
              </figure>
            </div>
            <Still mood="search" />
          </section>

          <section className="stop">
            <div className="sheet">
              <h2>Then, the alibi</h2>
              <p>
                Each claim is compared with the code at one exact commit. Here the scripts
                list has no db:migrate, only this. Nobody told the README.
              </p>
              <figure className="excerpt excerpt-code">
                <figcaption>
                  <strong>The code says</strong>
                </figcaption>
                <pre>
                  <code>{`"db:deploy": "node scripts/migrate.js"`}</code>
                </pre>
              </figure>
            </div>
            <Still mood="unsure" />
          </section>

          <section className="stop">
            <div className="sheet">
              <h2>No evidence, no accusation</h2>
              <p>
                Every finding names the file, the line and the words on it, and links to them. If something is missing, it
                says how many files were searched.
              </p>
              <p>The sample shop on the board has {contradictions} contradictions in one README.</p>
              <div className="actions">
                <Link href="/demo" className="button button-quiet">
                  Read that case
                </Link>
              </div>
            </div>
            <Still mood="found" />
          </section>

          <section className="stop">
            <div className="sheet">
              <h2>It knows proof from a hunch</h2>
              <dl className="degrees">
                <div>
                  <dt className="stamp stamp-verified">Verified by rule</dt>
                  <dd>A fixed rule proved it. The same commit always gives the same answer.</dd>
                </div>
                <div>
                  <dt className="stamp stamp-likely">Likely, AI judgment</dt>
                  <dd>An AI read the prose. Its quotes were checked against the file, its opinion could not be.</dd>
                </div>
                <div>
                  <dt className="stamp stamp-open">Inconclusive</dt>
                  <dd>Not enough to say. So it does not.</dd>
                </div>
              </dl>
              <p className="muted">It reads your repositories and never writes to them. Private code is never sent to an AI.</p>
              <div className="actions">
                <Link href="/repositories" className="button button-primary">
                  Open a case
                </Link>
              </div>
            </div>
            <Still mood="nothing" />
          </section>
        </div>
      </main>
    </div>
  );
}

/** Stands in for the 3D raccoon where it cannot or should not move. */
function Still({ mood }: { mood: Mood }) {
  return <Image className="stop-still" src={`/raccoon/${mood}.webp`} alt="" width={480} height={360} unoptimized />;
}
