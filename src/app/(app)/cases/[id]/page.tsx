import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ActionButton";
import { CaseSummary, type Case } from "@/components/case-file/CaseSummary";
import { ClaimList } from "@/components/case-file/ClaimList";
import { InvestigationProgress } from "@/components/InvestigationProgress";
import { reactionTo } from "@/components/raccoon/mood";
import { RaccoonMood } from "@/components/raccoon/RaccoonMood";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { getInvestigation, isView, listClaims, VIEW_NAMES, type View } from "@/server/investigations/case-file";

export const metadata: Metadata = { title: "Case" };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function load(ownerId: string, id: string): Promise<Case> {
  try {
    return await getInvestigation(ownerId, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}

export default async function CasePage({ params, searchParams }: Props) {
  const user = await requirePageUser();
  const investigation = await load(user.id, (await params).id);
  const { id, status, repository, commitSha } = investigation;
  const isRunning = status === "QUEUED" || status === "RUNNING";
  const hasResults = status === "SUCCEEDED" || status === "PARTIAL";
  return (
    <div className="stack stack-wide">
      <RaccoonMood {...reactionTo(investigation)} />
      {/* The key gives a new case fresh buttons when "Investigate again" leads from one case to the next. */}
      <header className="page-head" key={id}>
        <div>
          <h1 className="case-title">{repository.fullName}</h1>
          <p className="muted">
            Commit <span className="mono">{commitSha.slice(0, 7)}</span>
          </p>
        </div>
        {!isRunning && (
          <div className="actions">
            {hasResults && (
              // A plain link: this address is a download, so it must not be prefetched.
              <a className="button" href={`/api/investigations/${id}/report`} download>
                Download report
              </a>
            )}
            <ActionButton url="/api/investigations" method="POST" body={{ githubId: repository.githubId }} busyLabel="Opening case" openCase>
              Investigate again
            </ActionButton>
          </div>
        )}
      </header>
      {isRunning && <InvestigationProgress id={id} isQueued={status === "QUEUED"} openedAt={investigation.createdAt.toISOString()} />}
      {status === "FAILED" && (
        <section className="sheet empty" role="alert">
          <h2>This case could not be finished</h2>
          <p>{investigation.failureReason}</p>
        </section>
      )}
      {hasResults && <Results ownerId={user.id} investigation={investigation} query={await searchParams} />}
    </div>
  );
}

interface ResultsProps {
  ownerId: string;
  investigation: Case;
  query: Awaited<Props["searchParams"]>;
}

async function Results({ ownerId, investigation, query }: ResultsProps) {
  const view = isView(query.view) ? query.view : "contradicted";
  const { id, counts, aiCounts, repository, commitSha } = investigation;
  const totals = Object.fromEntries(VIEW_NAMES.map((name) => [name, counts[name] + aiCounts[name]])) as Record<View, number>;
  return (
    <>
      <CaseSummary investigation={investigation} />
      <ClaimList
        path={`/cases/${id}`}
        source={{ fullName: repository.fullName, commitSha }}
        totals={totals}
        view={view}
        result={await listClaims(ownerId, id, view, Number(query.page))}
        canDismiss
      />
      <p className="print-only">This page shows one part of the case. The downloaded report lists every contradiction.</p>
    </>
  );
}
