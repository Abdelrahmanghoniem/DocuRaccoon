import Image from "next/image";
import Link from "next/link";
import { ResultBadge, VerificationBadge } from "@/components/case/Badges";
import { Legend } from "@/components/case/Coverage";
import { Comparison } from "@/components/case/EvidenceView";
import { Companion } from "@/components/raccoon/Companion";
import { Sky } from "@/components/Sky";
import { LinkPending } from "@/components/LinkPending";
import { PageTransition } from "@/components/Transitions";
import { Topbar } from "@/components/Topbar";
import { DEMO_SOURCE } from "@/demo/case";
import { HOME_EXAMPLE } from "@/demo/home-example";

const STEPS = [
  {
    scene: "dusk",
    mood: "idle",
    title: "Connect repository",
    text: "Sign in and choose which GitHub repositories DocuRaccoon may read. It never writes to them.",
  },
  {
    scene: "night",
    mood: "search",
    title: "Investigate",
    text: "Commands, routes, variables, versions and paths in your docs are compared with the code of one exact commit.",
  },
  {
    scene: "dawn",
    mood: "found",
    title: "Review evidence",
    text: "Every finding shows the line in the docs beside the line in the code, and says how it was verified.",
  },
] as const;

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
              </div>
              <Companion mood="found" line="I found this in a README." />
              <Example />
            </div>
          </section>
          <div className="page home">
            <section aria-labelledby="how">
              <h2 id="how">One night, one case</h2>
              <p className="lead">A case is one commit of one repository, from the first question to the last piece of evidence.</p>
              <ol className="how">
                {STEPS.map(({ scene, mood, title, text }) => (
                  <li key={title}>
                    <div className="how-scene">
                      <Sky scene={scene} />
                      <Image src={`/raccoon/${mood}.webp`} alt="" width={200} height={150} unoptimized />
                    </div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </section>
            <section aria-labelledby="trust">
              <h2 id="trust">No evidence, no accusation</h2>
              <p className="lead">
                Each claim gets one of three results, and each result says who stands behind it. Something that was not found is
                not treated as missing until everything relevant was read.
              </p>
              <Legend />
            </section>
          </div>
        </main>
      </PageTransition>
      <footer className="footer">
        <p>DocuRaccoon reads your repositories and never writes to them. Private code is never sent to an AI service.</p>
      </footer>
    </>
  );
}

function Example() {
  const { finding } = HOME_EXAMPLE;
  return (
    <section className="example panel" aria-label="Example finding">
      <p className="badges">
        <ResultBadge result="contradicted" />
        <VerificationBadge by="rule" />
      </p>
      <h2>{finding!.title}</h2>
      <Comparison claim={HOME_EXAMPLE} source={DEMO_SOURCE} />
      <p className="example-more">
        <Link href="/demo">
          See the whole sample case
          <LinkPending />
        </Link>
      </p>
    </section>
  );
}
