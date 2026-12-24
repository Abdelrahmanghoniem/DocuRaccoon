import type { Metadata } from "next";
import Link from "next/link";
import { ResultIcon } from "@/components/case/Badges";
import { LinkPending } from "@/components/LinkPending";
import { Masthead } from "@/components/Masthead";
import { summaryOf } from "@/components/case/summary";
import { requirePageUser } from "@/server/auth/session";
import { listInvestigations } from "@/server/investigations/case-file";
import { getScore } from "@/server/investigations/score";
import { PageTransition } from "@/components/Transitions";
import { ScorePanel } from "@/components/ScorePanel";
import { onDay } from "@/dates";

export const metadata: Metadata = { title: "Cases" };

export default async function CasesPage() {
  const user = await requirePageUser();
  const [investigations, score] = await Promise.all([listInvestigations(user.id), getScore(user.id)]);

  if (investigations.length === 0) {
    return (
      <>
        <Masthead scene="dusk" raccoon={{ mood: "asleep", line: "Quiet. Too quiet." }}>
          <h1>No cases yet</h1>
          <p>Pick a repository, and DocuRaccoon compares what its docs say with what its code does.</p>
          <div className="actions">
            <Link className="button button-primary" href="/repositories">
              Choose a repository
            </Link>
            <Link className="button" href="/demo">
              See a finished case
            </Link>
          </div>
        </Masthead>
      </>
    );
  }
  return (
    <>
      <Masthead scene="dusk" raccoon={{ mood: "idle" }}>
        <h1>Cases</h1>
        <p>Newest first. Every case is private to you.</p>
        <div className="actions">
          <Link className="button button-primary" href="/repositories">
            Open a new case
            <LinkPending />
          </Link>
        </div>
      </Masthead>
      <PageTransition>
        <div className="page">
          <ul className="records">
            {investigations.map((investigation) => {
              const { label, result, isActive } = summaryOf(investigation);
              const { id, repository, commitSha, createdAt } = investigation;
              return (
                <li key={id} className="record record-link">
                  <div className="record-main">
                    <Link className="record-name" href={`/cases/${id}`}>
                      {repository.fullName}
                      <LinkPending />
                    </Link>
                    <p className="muted">
                      Commit <span className="mono">{commitSha.slice(0, 7)}</span>, opened{" "}
                      <time dateTime={createdAt.toISOString()}>{onDay(createdAt)}</time>
                    </p>
                  </div>
                  <span className="record-result" data-result={result} data-active={isActive || undefined}>
                    {result && <ResultIcon result={result} />}
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
          <ScorePanel score={score} />
        </div>
      </PageTransition>
    </>
  );
}
