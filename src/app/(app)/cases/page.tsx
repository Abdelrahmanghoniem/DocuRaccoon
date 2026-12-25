import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResultIcon } from "@/components/case/Badges";
import { summaryOf } from "@/components/case/summary";
import { LinkPending } from "@/components/LinkPending";
import { ScorePanel } from "@/components/ScorePanel";
import { PageHead } from "@/components/site/PageHead";
import { Skeleton } from "@/components/site/Skeleton";
import { PageTransition } from "@/components/Transitions";
import { onDay } from "@/dates";
import { requirePageUser } from "@/server/auth/session";
import { listInvestigations } from "@/server/investigations/case-file";
import { getScore } from "@/server/investigations/score";

export const metadata: Metadata = { title: "My checks" };

export default async function CasesPage() {
  const user = await requirePageUser();
  return (
    <>
      <PageHead>
        <h1>My checks</h1>
        <p className="muted">Newest first. Only you can see them.</p>
        <div className="actions">
          <Link className="button button-primary" href="/repositories">
            Check a project
            <LinkPending />
          </Link>
        </div>
      </PageHead>
      <PageTransition>
        <div className="page">
          <Suspense fallback={<Skeleton label="Loading your checks" />}>
            <Checks ownerId={user.id} />
          </Suspense>
          {/* On its own, so the list never waits for it. */}
          <Suspense>
            <Agreement ownerId={user.id} />
          </Suspense>
        </div>
      </PageTransition>
    </>
  );
}

const Agreement = async ({ ownerId }: { ownerId: string }) => <ScorePanel score={await getScore(ownerId)} />;

async function Checks({ ownerId }: { ownerId: string }) {
  const investigations = await listInvestigations(ownerId);
  if (investigations.length === 0) {
    return (
      <section className="panel empty">
        <h2>Nothing checked yet</h2>
        <p>Pick a project, and DocuRaccoon compares what its docs say with what its code does. It usually takes a few seconds.</p>
        <Link className="button" href="/demo">
          See a finished example
          <LinkPending />
        </Link>
      </section>
    );
  }
  return (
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
                <time dateTime={createdAt.toISOString()}>{onDay(createdAt)}</time>, version <span className="mono">{commitSha.slice(0, 7)}</span>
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
  );
}
