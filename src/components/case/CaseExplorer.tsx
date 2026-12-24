"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { CLASSIFICATION, classificationOf, verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { hrefTo, isFiltering, totalOf, type Filter, type Totals, type View } from "@/case/filter";
import { AnswerPicker } from "@/components/review/AnswerPicker";
import { saveAnswer } from "@/components/review/save-answer";
import { ResultIcon, SeverityTag } from "./Badges";
import { EvidenceView, titleOf, type Source } from "./EvidenceView";
import { FilterBar } from "./FilterBar";

/** Wide enough for the evidence beside the list. Keep it the same as in globals.css. */
const SPLIT = "(min-width: 64rem)";
const RESULTS = ["contradicted", "consistent", "inconclusive"] as const;
const VIEW_LABEL: Record<View, string> = {
  all: "All",
  contradicted: CLASSIFICATION.contradicted.label,
  consistent: CLASSIFICATION.consistent.label,
  inconclusive: CLASSIFICATION.inconclusive.label,
  "not-reviewed": "Not reviewed",
  dismissed: "False alarms",
};

interface Props {
  /** The address of the page that shows the case. */
  path: string;
  source: Source;
  totals: Totals;
  view: View;
  filter: Filter;
  result: { claims: CaseClaim[]; page: number; pages: number; total: number };
  /** How many contradictions have no answer yet. */
  unanswered: number;
  /** The sample case has nobody to remember answers for. */
  isPractice?: boolean;
  /** The finding a shared link points at. */
  initialClaim?: string;
}

/** The findings of a case: numbers, filters, the list, and the evidence of the selected one. */
export function CaseExplorer({ path, source, totals, view, filter, result, unanswered, isPractice = false, initialClaim }: Props) {
  const { page, pages, total } = result;
  const router = useRouter();
  // Shown at once. The page itself follows when the server has answered.
  const [answers, setAnswers] = useState<Record<string, CaseClaim["answer"]>>({});
  const claims = result.claims.map((claim) => (claim.id in answers ? { ...claim, answer: answers[claim.id]! } : claim));
  const [opened, setOpened] = useState(initialClaim);
  // Beside the list there is always one to show. Below a row, only the one that was opened.
  const shown = claims.find(({ id }) => id === opened) ?? claims[0];

  function open(id: string, canClose: boolean) {
    const isSplit = window.matchMedia(SPLIT).matches;
    const next = canClose && !isSplit && id === opened ? undefined : id;
    setOpened(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("claim", next);
    else url.searchParams.delete("claim");
    window.history.replaceState(null, "", url);
    // Closing the previous one can move this row off the screen.
    if (!isSplit) requestAnimationFrame(() => document.getElementById(`finding-${id}`)?.scrollIntoView({ block: "nearest" }));
  }

  /** Up and down walk through the list, and the evidence follows when it is beside it. */
  function walk(event: KeyboardEvent<HTMLUListElement>) {
    if ((event.key !== "ArrowDown" && event.key !== "ArrowUp") || !(event.target instanceof HTMLElement)) return;
    const index = claims.findIndex(({ id }) => `finding-${id}` === (event.target as HTMLElement).id);
    const next = index === -1 ? undefined : claims[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    document.getElementById(`finding-${next.id}`)?.focus();
    if (window.matchMedia(SPLIT).matches) open(next.id, false);
  }

  /** Stores the answer and moves on to the next open question, so a list is worked through without scrolling. */
  async function answer(claim: CaseClaim, value: CaseClaim["answer"]): Promise<string | undefined> {
    const problem = isPractice ? undefined : await saveAnswer(claim.id, value);
    if (problem) return problem;
    setAnswers((all) => ({ ...all, [claim.id]: value }));
    if (!isPractice) router.refresh();
    if (claim.outcome !== "CONTRADICTED" || !value) return undefined;
    const index = claims.indexOf(claim);
    const next = [...claims.slice(index + 1), ...claims.slice(0, index)].find((item) => item.outcome === "CONTRADICTED" && !item.answer);
    if (next) open(next.id, false);
    document.getElementById(next ? `finding-${next.id}` : "claims")?.focus({ preventScroll: true });
    return undefined;
  }

  const evidenceOf = (claim: CaseClaim) => (
    <EvidenceView claim={claim} source={source}>
      <AnswerPicker claim={claim} onAnswer={(value) => answer(claim, value)} />
    </EvidenceView>
  );
  const views: View[] = ["all", ...RESULTS, ...(totals.dismissed > 0 || view === "dismissed" ? (["dismissed"] as const) : [])];
  const inView = totalOf(totals, view);
  const contradictions = totals.contradicted + totals.dismissed;
  const checked = isPractice ? Object.values(answers).filter(Boolean).length : contradictions - unanswered;
  return (
    <section className="explorer">
      <div className="explorer-bar">
        <nav className="tabs" aria-label="Findings by result">
          {views.map((item) => (
            <Link
              key={item}
              className="tab"
              data-view={item}
              href={hrefTo(path, item, item === "consistent" || item === "inconclusive" ? { ...filter, severity: undefined } : filter)}
              aria-current={item === view ? "page" : undefined}
              scroll={false}
            >
              {RESULTS.map((name) => name === item && <ResultIcon key={name} result={name} />)}
              {VIEW_LABEL[item]} <strong>{totalOf(totals, item)}</strong>
            </Link>
          ))}
        </nav>
        <FilterBar path={path} view={view} filter={filter} />
      </div>
      <div className="split">
        <div className="list">
          {/* Receives the focus after the last answer. */}
          <h2 id="claims" className={isFiltering(filter) ? "list-title" : "visually-hidden"} tabIndex={-1} role="status">
            {isFiltering(filter) ? `${total} of ${inView} match` : `${VIEW_LABEL[view]}: ${total}`}
          </h2>
          {view === "contradicted" && !isFiltering(filter) && contradictions > 0 && (
            <div className="checked">
              <progress value={checked} max={contradictions} aria-label="Contradictions you checked" />
              <span>{checked === contradictions ? "All checked" : `${checked} of ${contradictions} checked`}</span>
            </div>
          )}
          {claims.length === 0 ? (
            <Empty path={path} view={view} isFiltered={isFiltering(filter) && inView > 0} />
          ) : (
            <ul className="rows" onKeyDown={walk}>
              {claims.map((claim) => (
                <li key={claim.id} className="row" data-result={classificationOf(claim)}>
                  <Row claim={claim} isShown={claim === shown} isOpen={claim.id === opened} onOpen={() => open(claim.id, true)} />
                  {claim.id === opened && <div className="row-evidence">{evidenceOf(claim)}</div>}
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav className="pager" aria-label="Pages">
              <span className="muted">
                {page} of {pages}
              </span>
              {page > 1 && (
                <Link className="button button-small" href={`${hrefTo(path, view, filter, page - 1)}#claims`}>
                  Previous
                </Link>
              )}
              {page < pages && (
                <Link className="button button-small" href={`${hrefTo(path, view, filter, page + 1)}#claims`}>
                  Next
                </Link>
              )}
            </nav>
          )}
        </div>
        {shown && (
          <section className="split-evidence" aria-label="Evidence" key={shown.id} tabIndex={0}>
            {evidenceOf(shown)}
          </section>
        )}
      </div>
    </section>
  );
}

interface RowProps {
  claim: CaseClaim;
  isShown: boolean;
  isOpen: boolean;
  onOpen: () => void;
}

/** One line: enough to choose from. Everything else is in the evidence. */
function Row({ claim, isShown, isOpen, onOpen }: RowProps) {
  const { finding, answer } = claim;
  const result = classificationOf(claim);
  return (
    <button
      type="button"
      id={`finding-${claim.id}`}
      className="row-button"
      data-shown={isShown || undefined}
      data-answered={answer ? true : undefined}
      aria-expanded={isOpen}
      onClick={onOpen}
    >
      {answer ? <span className="row-check" aria-hidden="true" /> : <ResultIcon result={result} />}
      <span className="visually-hidden">
        {CLASSIFICATION[result].label}
        {answer && ", you answered"}:
      </span>
      <span className={finding ? "row-title" : "row-title mono"}>{titleOf(claim)}</span>
      {verificationOf(claim) === "ai" && <span className="row-ai">AI</span>}
      {finding && result === "contradicted" && <SeverityTag severity={finding.severity} />}
    </button>
  );
}

function Empty({ path, view, isFiltered }: { path: string; view: View; isFiltered: boolean }) {
  return (
    <div className="panel empty">
      <p>{isFiltered ? "No finding matches this search and these filters." : "There is nothing with this result in the case."}</p>
      {!isFiltered && view !== "all" && (
        <Link className="button" href={hrefTo(path, "all")}>
          Show all findings
        </Link>
      )}
    </div>
  );
}
