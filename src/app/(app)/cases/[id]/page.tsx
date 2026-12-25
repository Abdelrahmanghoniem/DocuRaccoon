import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { notFound } from "next/navigation";
import { readQuery, type Outcome, type Totals } from "@/case/filter";
import { ActionButton } from "@/components/ActionButton";
import { CaseExplorer } from "@/components/case/CaseExplorer";
import { Coverage } from "@/components/case/Coverage";
import { Follow } from "@/components/case/Follow";
import { RunView } from "@/components/case/RunView";
import { verdictOn } from "@/components/case/summary";
import { PageHead } from "@/components/site/PageHead";
import { Skeleton } from "@/components/site/Skeleton";
import { PageTransition } from "@/components/Transitions";
import { onDay } from "@/dates";
import { groq } from "@/server/ai/groq";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { firstOpen, getInvestigation, listClaims, listToFix } from "@/server/investigations/case-file";
import { proseCoverage } from "@/server/investigations/prose-coverage";

export const metadata: Metadata = { title: "Result" };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

type Case = Awaited<ReturnType<typeof getInvestigation>>;

async function load(ownerId: string, id: string): Promise<Case> {
  try {
    return await getInvestigation(ownerId, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}

const STATUS_LABEL = {
  QUEUED: "Queued",
  RUNNING: "Checking",
  SUCCEEDED: "Finished",
  PARTIAL: "Partly checked",
  FAILED: "Failed",
} as const;

export default async function CasePage({ params, searchParams }: Props) {
  const user = await requirePageUser();
  const investigation = await load(user.id, (await params).id);
  const { id, status, repository, commitSha, createdAt, finishedAt, counts, aiCounts, hasResults } = investigation;
  const isRunning = status === "QUEUED" || status === "RUNNING";
  const totals = Object.fromEntries(Object.entries(counts).map(([name, n]) => [name, n + aiCounts[name as Outcome]])) as Totals;
  return (
    <>
      <PageHead>
        <p className="meta">
          <span className="status" data-status={status}>
            {STATUS_LABEL[status]}
          </span>
          <a className="mono" href={`https://github.com/${repository.fullName}/tree/${commitSha}`} target="_blank" rel="noreferrer">
            Version{" "}
            {commitSha.slice(0, 7)}
          </a>
          {!isRunning && <span className="muted">{onDay(finishedAt ?? createdAt)}</span>}
        </p>
        <h1 className="case-title">{repository.fullName}</h1>
        {/* A number of mismatches needs no words: it is on the tab below. */}
        {hasResults && !isRunning && totals.contradicted === 0 && <p className="verdict">{verdictOn(totals)}</p>}
        {status === "FAILED" && (
          <p className="verdict" role="alert">
            This check could not be finished. {investigation.failureReason}
          </p>
        )}
        {!isRunning && (
          // The key gives a new case fresh buttons when "Check again" leads from one case to the next.
          <div className="actions" key={id}>
            {hasResults && (
              // A plain link: this address is a download, so it must not be prefetched.
              <a className="button" href={`/api/investigations/${id}/report`} download>
                Download report
              </a>
            )}
            <ActionButton
              url="/api/investigations"
              method="POST"
              body={{ githubId: repository.githubId }}
              busyLabel="Starting"
              openCase
              isPrimary={status === "FAILED"}
            >
              Check again
            </ActionButton>
          </div>
        )}
      </PageHead>
      <PageTransition key={id}>
        <div className="page">
          {isRunning && hasResults && <Follow id={id} hasResults readsProse={!proseSkipped(repository.isPrivate)} />}
          {hasResults ? (
            <ViewTransition key="results" enter="reveal" default="none">
              <div className="results">
                {/* What this case is stands on the page already. The list follows. */}
                <Suspense fallback={<Skeleton label="Loading the results" rows={6} />}>
                  <Results ownerId={user.id} investigation={investigation} totals={totals} query={await searchParams} />
                </Suspense>
              </div>
            </ViewTransition>
          ) : (
            <ViewTransition key="run" exit="reveal" default="none">
              <div>
                <RunView id={id} run={investigation.run} openedAt={createdAt.toISOString()} />
              </div>
            </ViewTransition>
          )}
        </div>
      </PageTransition>
    </>
  );
}

/** Why the AI will not read this case is explained with the results. */
const proseSkipped = (isPrivate: boolean) => isPrivate || !groq();

interface ResultsProps {
  ownerId: string;
  investigation: Case;
  totals: Totals;
  query: Awaited<Props["searchParams"]>;
}

async function Results({ ownerId, investigation, totals, query }: ResultsProps) {
  const { id, repository, commitSha, counts, docsRead, filesRead, filesSkipped } = investigation;
  const { view, filter, page } = readQuery(query, totals);
  const { summary, gap } = proseCoverage(investigation);
  const [result, toFix, open] = await Promise.all([listClaims(ownerId, id, view, page, filter), listToFix(ownerId, id), firstOpen(ownerId, id)]);
  return (
    <>
      {gap && <p className="notice">{gap} Check it again later to continue.</p>}
      <CaseExplorer
        key={id}
        path={`/cases/${id}`}
        source={{ fullName: repository.fullName, commitSha }}
        totals={totals}
        view={view}
        filter={filter}
        result={result}
        unanswered={investigation.unanswered}
        firstOpen={open}
        toFix={toFix}
        initialClaim={typeof query.claim === "string" ? query.claim : undefined}
      />
      <Coverage
        claims={counts.contradicted + counts.inconclusive + counts.consistent + counts.dismissed}
        docsRead={docsRead ?? 0}
        filesRead={filesRead ?? 0}
        filesSkipped={filesSkipped ?? 0}
        prose={investigation.finishedAt ? summary : undefined}
      />
      <p className="print-only">This page shows one part of the result. The downloaded report lists every mismatch.</p>
    </>
  );
}
