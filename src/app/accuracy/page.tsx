import type { Metadata } from "next";
import { AI, MATCHES_CHECKED, MEASURED, PLANTED, ROUND } from "@/accuracy/results";
import { AccuracySummary } from "@/components/accuracy/AccuracySummary";
import { PlantedChart } from "@/components/accuracy/PlantedChart";
import { Footer } from "@/components/site/Footer";
import { PageHead } from "@/components/site/PageHead";
import { PublicHeader } from "@/components/site/PublicHeader";
import { PageTransition } from "@/components/Transitions";
import { DEMO_SOURCE } from "@/demo/case";

export const metadata: Metadata = {
  title: "Accuracy",
  description: "How often DocuRaccoon is right, and when to double-check it.",
};

const number = new Intl.NumberFormat("en");

export default function AccuracyPage() {
  return (
    <>
      <PublicHeader />
      <main id="main">
        <PageHead>
          <h1>Can you trust it?</h1>
          <p className="muted">
            We tested it on {ROUND.projects} real projects it had never seen. Measured on {MEASURED}.
          </p>
        </PageHead>
        <PageTransition>
          <div className="page accuracy-page">
            <AccuracySummary />

            <section aria-labelledby="trust">
              <h2 id="trust">When to trust it, and when to look twice</h2>
              <ul className="plain-list">
                <li>
                  <strong>It says “match”.</strong> The file, command or setting that the sentence names really exists. The rest of the sentence is not checked. We looked up{" "}
                  {MATCHES_CHECKED.checked} of these at random, and {MATCHES_CHECKED.right} were right.
                </li>
                <li>
                  <strong>It says “mismatch”.</strong> Look before you change anything. Some are false alarms.
                </li>
                <li>
                  <strong>It says “can’t tell”.</strong> Nobody has checked that sentence yet. Read it yourself.
                </li>
                <li>
                  <strong>It says nothing.</strong> It skips sentences it doesn’t recognize. So “no mismatches” does not mean that everything is right.
                </li>
                <li>
                  <strong>It says “AI opinion”.</strong> Treat it as a hint. We have only tried the AI on {AI.statements} sentences. {AI.wrong} were wrong, and it
                  spotted {AI.found}. The three numbers above do not include the AI.
                </li>
              </ul>
            </section>

            <section aria-labelledby="planted">
              <h2 id="planted">Which mistakes does it find?</h2>
              <p>It finds most mistakes in file names, commands and version numbers. With settings and web addresses it is almost never sure, so check those yourself.</p>
              <PlantedChart />
              <ul className="visually-hidden">
                {PLANTED.map(({ kind, found, unsure, missed }) => (
                  <li key={kind}>
                    {kind}: found {found} of {found + unsure + missed}
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="how">
              <h2 id="how">How we tested</h2>
              <p>
                We picked the projects at random from recently updated ones, so we could not choose easy ones. The software gave {number.format(ROUND.statements)} answers. Claude, the AI
                assistant that helped to build this site, compared every warning and those {MATCHES_CHECKED.checked} matches with the code. If one project repeats the same mistake, we count it once.
              </p>
              <p>
                <a href={`https://github.com/${DEMO_SOURCE.fullName}/blob/main/docs/accuracy-round-7.md`} target="_blank" rel="noreferrer">
                  See every warning we judged<span className="visually-hidden">, on GitHub, opens in a new tab</span>
                </a>
              </p>
            </section>
          </div>
        </PageTransition>
      </main>
      <Footer />
    </>
  );
}
