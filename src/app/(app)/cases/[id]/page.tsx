import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvestigationProgress } from "@/components/InvestigationProgress";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { getInvestigation } from "@/server/investigations/service";

export const metadata: Metadata = { title: "Case" };

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

type Case = Awaited<ReturnType<typeof getInvestigation>>;

const SEVERITY_LABEL = { HIGH: "High", MEDIUM: "Medium", LOW: "Low" } as const;

async function load(ownerId: string, id: string): Promise<Case> {
  try {
    return await getInvestigation(ownerId, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const investigation = await load(user.id, (await params).id);
  const { status, repository, commitSha } = investigation;
  return (
    <>
      <h1 className="mono case-title">{repository.fullName}</h1>
      <p className="muted">
        Commit <span className="mono">{commitSha.slice(0, 7)}</span>
      </p>
      {status === "FAILED" ? (
        <section className="panel stack" role="alert">
          <h2>This case could not be finished</h2>
          <p className="muted">{investigation.failureReason}</p>
          <Link className="button" href="/repositories">
            Back to repositories
          </Link>
        </section>
      ) : status === "QUEUED" || status === "RUNNING" ? (
        <InvestigationProgress id={investigation.id} />
      ) : (
        <Results investigation={investigation} />
      )}
    </>
  );
}

function Results({ investigation }: { investigation: Case }) {
  const { counts, aiCounts, contradictions, docsRead, filesRead, filesSkipped, repository, commitSha } = investigation;
  const source = { fullName: repository.fullName, commitSha };
  const total = counts.contradicted + counts.inconclusive + counts.consistent;
  const reviewed = aiCounts.contradicted + aiCounts.inconclusive + aiCounts.consistent;
  return (
    <div className="stack">
      <p>
        Rules checked {count(total, "claim")} in {count(docsRead ?? 0, "document")} against {count(filesRead ?? 0, "file")}:{" "}
        {counts.contradicted} contradicted,{" "}
        {counts.inconclusive} inconclusive, {counts.consistent} consistent.
        {filesSkipped ? ` ${count(filesSkipped, "file")} could not be read.` : ""}
      </p>
      <AiSummary investigation={investigation} reviewed={reviewed} />
      {contradictions.length === 0 ? (
        <section className="panel">
          <h2>No contradictions found</h2>
          <p className="muted">
            {total + reviewed === 0
              ? "Nothing in the docs could be checked against the code."
              : "Nothing that was checked disagrees with the code. That does not prove the rest of the docs right."}
          </p>
        </section>
      ) : (
        <ul className="case-list">
          {contradictions.map(({ claim, finding }) => (
            <li key={claim.id} className="panel stack">
              <h2>
                {finding.title} <span className="tag">{SEVERITY_LABEL[finding.severity]}</span>{" "}
                <span className="tag">{finding.verdict === "VERIFIED" ? "Verified by rule" : "Likely, AI judgment"}</span>
              </h2>
              <p>{finding.explanation}</p>
              <Excerpt label="The docs say" source={source} path={claim.path} line={claim.startLine} text={claim.text} />
              {finding.evidence.map((item) =>
                item.path && item.startLine && item.excerpt !== null ? (
                  <Excerpt key={item.id} label="The code says" source={source} path={item.path} line={item.startLine} text={item.excerpt} />
                ) : (
                  <p key={item.id} className="muted">
                    Searched {count(item.filesSearched ?? 0, "file")} for {item.searchedFor}. No match.
                  </p>
                ),
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AiSummary({ investigation, reviewed }: { investigation: Case; reviewed: number }) {
  const { aiCounts, aiModel, statementsFound, repository } = investigation;
  if (statementsFound === null) {
    if (investigation.status === "PARTIAL") return <p className="panel">Prose could not be reviewed this time. Only rules were used.</p>;
    return repository.isPrivate ? (
      <p className="muted">This repository is private, so nothing was sent to an AI service and prose was not checked.</p>
    ) : null;
  }
  if (statementsFound === 0) return null;
  const shortlisted = reviewed + aiCounts.notReviewed;
  return (
    <div className="stack">
      <p>
        AI reviewed {reviewed} of {count(statementsFound, "statement")} in prose: {aiCounts.contradicted} likely contradicted,{" "}
        {aiCounts.inconclusive} inconclusive, {aiCounts.consistent} apparently consistent.
        {aiModel ? ` Model: ${aiModel}.` : ""}
        {statementsFound > shortlisted ? ` Only the ${shortlisted} most checkable are considered per case.` : ""}
      </p>
      {aiCounts.notReviewed > 0 && (
        <p className="panel">
          {count(aiCounts.notReviewed, "statement")} on the shortlist {aiCounts.notReviewed === 1 ? "was" : "were"} not reviewed.
          The free AI plan covers only a few at a time, and sometimes the service does not answer. Investigate the repository
          again later to continue where this case stopped.
        </p>
      )}
    </div>
  );
}

interface ExcerptProps {
  label: string;
  source: { fullName: string; commitSha: string };
  path: string;
  line: number;
  text: string;
}

/** Links to the exact line of the pinned commit, so anyone with access can check it. */
function Excerpt({ label, source, path, line, text }: ExcerptProps) {
  const file = path.split("/").map(encodeURIComponent).join("/");
  // GitHub renders Markdown, which has no line anchors, unless asked for the plain file.
  const href = `https://github.com/${source.fullName}/blob/${source.commitSha}/${file}?plain=1#L${line}`;
  return (
    <figure className="excerpt">
      <figcaption>
        {label}{" "}
        <a className="mono" href={href} target="_blank" rel="noreferrer">
          {path}:{line}
        </a>
      </figcaption>
      <pre>
        <code>{text}</code>
      </pre>
    </figure>
  );
}
