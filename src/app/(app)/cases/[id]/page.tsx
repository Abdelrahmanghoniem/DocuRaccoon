import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readQuery, type Outcome, type Totals } from "@/case/filter";
import { ActionButton } from "@/components/ActionButton";
import { CaseExplorer } from "@/components/case/CaseExplorer";
import { Coverage } from "@/components/case/Coverage";
import { RunView } from "@/components/case/RunView";
import { verdictOn } from "@/components/case/summary";
import { Masthead } from "@/components/Masthead";
import { reactionTo } from "@/components/raccoon/mood";
import { count } from "@/count";
import { onDay } from "@/dates";
import { groq } from "@/server/ai/groq";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { getInvestigation, listClaims } from "@/server/investigations/case-file";
import { proseCoverage } from "@/server/investigations/prose-coverage";

export const metadata: Metadata = { title: "Case" };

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
  RUNNING: "Investigating",
  SUCCEEDED: "Completed",
  PARTIAL: "Partly reviewed",
  FAILED: "Failed",
} as const;

export default async function CasePage({ params, searchParams }: Props) {
  const user = await requirePageUser();
  const investigation = await load(user.id, (await params).id);
  const { id, status, repository, commitSha, createdAt, finishedAt, counts, aiCounts, unanswered, toFix } = investigation;
  const isRunning = status === "QUEUED" || status === "RUNNING";
  const hasResults = status === "SUCCEEDED" || status === "PARTIAL";
  const totals = Object.fromEntries(Object.entries(counts).map(([name, n]) => [name, n + aiCounts[name as Outcome]])) as Totals;
  return (
    <>
      <Masthead scene={hasResults ? "dawn" : "night"} raccoon={reactionTo(investigation)}>
        <p className="meta">
          <span className="status" data-status={status}>
            {STATUS_LABEL[status]}
          </span>
          <a className="mono" href={`https://github.com/${repository.fullName}/tree/${commitSha}`} target="_blank" rel="noreferrer">
            <span className="visually-hidden">Commit </span>
            {commitSha.slice(0, 7)}
          </a>
          <span>{finishedAt && !isRunning ? `Finished ${onDay(finishedAt)}` : `Opened ${onDay(createdAt)}`}</span>
        </p>
        <h1 className="case-title">{repository.fullName}</h1>
        {hasResults && <p className="verdict">{verdictOn(totals)}</p>}
        {status === "FAILED" && (
          <p className="verdict" role="alert">
            This case could not be finished. {investigation.failureReason}
          </p>
        )}
        {!isRunning && (
          // The key gives a new case fresh buttons when "Investigate again" leads from one case to the next.
          <div className="actions" key={id}>
            {hasResults && unanswered + toFix > 0 && (
              <Link className={unanswered > 0 ? "button button-primary" : "button"} href={`/cases/${id}/review`}>
                {unanswered > 0 ? `Review ${count(unanswered, "contradiction")}` : "Open your fix list"}
              </Link>
            )}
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
              busyLabel="Opening case"
              openCase
              isPrimary={status === "FAILED"}
            >
              Investigate again
            </ActionButton>
          </div>
        )}
      </Masthead>
      <div className="page">
        {hasResults ? (
          <Results ownerId={user.id} investigation={investigation} totals={totals} query={await searchParams} />
        ) : (
          <RunView id={id} run={investigation.run} openedAt={createdAt.toISOString()} proseSkipped={proseSkipped(repository.isPrivate)} />
        )}
      </div>
    </>
  );
}

function proseSkipped(isPrivate: boolean): string | undefined {
  if (isPrivate) return "Private code is never sent to an AI service.";
  return groq() ? undefined : "No AI service is set up on this server.";
}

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
  return (
    <>
      {gap && <p className="notice">{gap} Investigate again later to continue where this case stopped.</p>}
      <CaseExplorer
        key={id}
        path={`/cases/${id}`}
        source={{ fullName: repository.fullName, commitSha }}
        totals={totals}
        view={view}
        filter={filter}
        result={await listClaims(ownerId, id, view, page, filter)}
        canAnswer
        initialClaim={typeof query.claim === "string" ? query.claim : undefined}
      />
      <Coverage
        claims={counts.contradicted + counts.inconclusive + counts.consistent + counts.dismissed}
        docsRead={docsRead ?? 0}
        filesRead={filesRead ?? 0}
        filesSkipped={filesSkipped ?? 0}
        prose={summary}
      />
      <p className="print-only">This page shows one part of the case. The downloaded report lists every contradiction.</p>
    </>
  );
}
