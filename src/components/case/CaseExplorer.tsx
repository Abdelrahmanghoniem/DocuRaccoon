"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, ViewTransition, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { CLASSIFICATION, classificationOf, verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { toFixIn } from "@/case/fix-list";
import { headlineOf, titleOf } from "@/case/plain";
import { hrefTo, isFiltering, needsFilters, tabsOf, totalOf, type Filter, type Totals, type View } from "@/case/filter";
import { AnswerPicker } from "@/components/review/AnswerPicker";
import { showStamp } from "@/components/review/stamp";
import { LinkPending } from "@/components/LinkPending";
import { count } from "@/count";
import { saveAnswer } from "@/components/review/save-answer";
import { ResultIcon, SeverityTag } from "./Badges";
import { EvidenceView, type Source } from "./EvidenceView";
import { FilterBar } from "./FilterBar";
import { FixList } from "./FixList";

/** Wide enough for the evidence beside the list. Keep it the same as in globals.css. */
const SPLIT = "(min-width: 64rem)";
const RESULTS = ["contradicted", "consistent", "inconclusive"] as const;
const VIEW_LABEL: Record<View, string> = {
  all: "All",
  contradicted: "Mismatches",
  consistent: "Matches",
  inconclusive: CLASSIFICATION.inconclusive.label,
  "not-reviewed": "Not checked",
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
  /** The first of them, and the page of the contradictions it is on. */
  firstOpen?: { id: string; page: number };
  /** What the user confirmed as wrong, over the whole case. */
  toFix: CaseClaim[];
  /** The sample case has nobody to remember answers for. */
  isPractice?: boolean;
  /** The finding a shared link points at. */
  initialClaim?: string;
}

/** The findings of a case: the list, the evidence and question of the selected one, and what is left to fix. */
export function CaseExplorer({ path, source, totals, view, filter, result, unanswered, firstOpen, toFix, isPractice = false, initialClaim }: Props) {
  const { page, pages, total } = result;
  const router = useRouter();
  // Shown at once. The page itself follows when the server has answered.
  const [changed, setChanged] = useState<Record<string, CaseClaim>>({});
  const claims = result.claims.map((claim) => (claim.id in changed ? { ...claim, answer: changed[claim.id]!.answer } : claim));
  const [chosen, setChosen] = useState(initialClaim);
  // A finding on another page. It opens when that page has arrived.
  const [awaited, setAwaited] = useState<string>();
  const opened = claims.some(({ id }) => id === awaited) ? awaited : chosen;
  // Reached with the arrow keys. It appears at once, because motion would slow down reading through a list.
  const [walkedTo, setWalkedTo] = useState<string>();
  // The finding that is being stamped. The next one opens when that was seen, unless the user went elsewhere meanwhile.
  const [stamped, setStamped] = useState<string>();
  const latest = useRef(initialClaim);
  // Beside the list there is always one to show. Below a row, only the one that was opened.
  const shown = claims.find(({ id }) => id === opened) ?? claims[0];

  // A refresh every few seconds must not move anything. Only when rows come or go do the others slide to their place.
  const rows = claims.map(({ id }) => id).join();
  const [settledRows, setSettledRows] = useState(rows);
  const isMoving = rows !== settledRows;
  useEffect(() => {
    const timer = setTimeout(() => setSettledRows(rows));
    return () => clearTimeout(timer);
  }, [rows]);

  function open(id: string, { canClose = false, isWalking = false } = {}) {
    const isSplit = window.matchMedia(SPLIT).matches;
    const next = canClose && !isSplit && id === opened ? undefined : id;
    // On the page before the lines below look where the row is.
    flushSync(() => {
      setChosen(next);
      setAwaited(undefined);
      if (id !== shown?.id) setWalkedTo(isWalking ? id : undefined);
    });
    latest.current = next;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("claim", next);
    else url.searchParams.delete("claim");
    window.history.replaceState(null, "", url);
    // Its evidence is below the row, so the row goes to the top. Closing one only has to keep it on the screen.
    if (!isSplit) document.getElementById(`finding-${id}`)?.scrollIntoView({ block: next ? "start" : "nearest" });
  }

  /** Up and down walk through the list, and the evidence follows when it is beside it. */
  function walk(event: KeyboardEvent<HTMLUListElement>) {
    if ((event.key !== "ArrowDown" && event.key !== "ArrowUp") || !(event.target instanceof HTMLElement)) return;
    const index = claims.findIndex(({ id }) => `finding-${id}` === (event.target as HTMLElement).id);
    const next = index === -1 ? undefined : claims[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    document.getElementById(`finding-${next.id}`)?.focus();
    if (window.matchMedia(SPLIT).matches) open(next.id, { isWalking: true });
  }

  /** Stores the answer and moves on to the next open question, so a list is worked through without scrolling. */
  async function answer(claim: CaseClaim, value: CaseClaim["answer"]): Promise<string | undefined> {
    const problem = isPractice ? undefined : await saveAnswer(claim.id, value);
    if (problem) return problem;
    setChanged((all) => ({ ...all, [claim.id]: { ...claim, answer: value } }));
    // The refresh comes last: it can take the finding out of this list.
    const refresh = () => !isPractice && router.refresh();
    const before = latest.current;
    if (value) {
      setStamped(claim.id);
      await showStamp();
      setStamped(undefined);
    }
    if (claim.outcome !== "CONTRADICTED" || !value || latest.current !== before) return void refresh();
    const index = claims.indexOf(claim);
    const next = [...claims.slice(index + 1), ...claims.slice(0, index)].find(isOpenQuestion);
    if (next) open(next.id);
    const target = document.getElementById(next ? `finding-${next.id}` : "claims");
    target?.focus({ preventScroll: true });
    // What came out stands above the list, which can be far up on a phone.
    if (!next) target?.scrollIntoView({ block: "nearest" });
    refresh();
    return undefined;
  }

  const evidenceOf = (claim: CaseClaim) => (
    <EvidenceView claim={claim} source={source}>
      <AnswerPicker claim={claim} onAnswer={(value) => answer(claim, value)} />
    </EvidenceView>
  );
  const inView = totalOf(totals, view);
  const contradictions = totals.contradicted + totals.dismissed;
  const practiced = Object.values(changed).filter(({ outcome, answer: said }) => outcome === "CONTRADICTED" && said);
  const checked = isPractice ? practiced.length : contradictions - unanswered;
  const falseAlarms = isPractice ? practiced.filter(({ answer: said }) => said === "DOCS_RIGHT").length : totals.dismissed;
  const isDone = checked === contradictions;
  const showsProgress = contradictions > 0 && !isFiltering(filter) && (view === "contradicted" || (isDone && (view === "all" || view === "dismissed")));
  const listsContradictions = view === "contradicted" || view === "all";
  const openElsewhere = !listsContradictions || claims.some(isOpenQuestion) || claims.some(({ id }) => id === firstOpen?.id) ? undefined : firstOpen;
  const fixes = toFixIn(toFix, changed);
  return (
    <section className="explorer">
      <div className="explorer-bar">
        <nav className="tabs" aria-label="Findings by result">
          {tabsOf(totals, view).map((item) => (
            <Link
              key={item}
              className="tab"
              data-view={item}
              href={hrefTo(path, item, item === "consistent" || item === "inconclusive" ? { ...filter, severity: undefined } : filter)}
              aria-current={item === view ? "page" : undefined}
              scroll={false}
            >
              {item === view && (
                <ViewTransition name="tab-pill" share="tab-pill" default="none">
                  <span className="tab-pill" />
                </ViewTransition>
              )}
              {RESULTS.map((name) => name === item && <ResultIcon key={name} result={name} />)}
              {VIEW_LABEL[item]} <strong key={totalOf(totals, item)}>{totalOf(totals, item)}</strong>
              <LinkPending />
            </Link>
          ))}
        </nav>
        {needsFilters(totals, view, filter) && <FilterBar path={path} view={view} filter={filter} />}
      </div>
      <div className="split">
        <div className="list">
          {/* Receives the focus after the last answer. */}
          <h2 id="claims" className={isFiltering(filter) ? "list-title" : "visually-hidden"} tabIndex={-1} role="status">
            {isFiltering(filter) ? `${total} of ${inView} match` : `${VIEW_LABEL[view]}: ${total}`}
          </h2>
          {showsProgress && (
            <div className="checked" data-done={isDone || undefined}>
              <progress value={checked} max={contradictions} aria-label="Mismatches you checked" />
              <span>
                {isDone
                  ? `All checked: ${contradictions - falseAlarms} to fix, ${count(falseAlarms, "false alarm")}`
                  : `${checked} of ${contradictions} checked`}
              </span>
            </div>
          )}
          {(fixes.length > 0 || openElsewhere) && (
            <div className="actions">
              {openElsewhere && (
                <Link
                  className="button button-small"
                  href={`${hrefTo(path, "contradicted", {}, openElsewhere.page)}#claims`}
                  onClick={() => setAwaited(openElsewhere.id)}
                >
                  Go to the {unanswered} still open
                  <LinkPending />
                </Link>
              )}
              {fixes.length > 0 && (
                <a className="to-fixes" href="#fix-list">
                  Your fix list ({fixes.length})
                </a>
              )}
            </div>
          )}
          {claims.length === 0 ? (
            <Empty path={path} view={view} isFiltered={isFiltering(filter) && inView > 0} />
          ) : (
            // Another list fades in. In the same list, rows that come, go or move show where.
            <ViewTransition key={hrefTo(path, view, filter, page)} enter="list" exit="list" default="none">
              <ul className="rows" onKeyDown={walk}>
                {claims.map((claim) => (
                  <ViewTransition key={claim.id} enter="row-in" exit="row-out" update={isMoving ? "row-move" : "none"} default="none">
                    <li className="row" data-result={classificationOf(claim)}>
                      <Row claim={claim} isShown={claim === shown} isOpen={claim.id === opened} onOpen={() => open(claim.id, { canClose: true })} />
                      {claim.id === opened && (
                        <div className="row-evidence" data-stamping={claim.id === stamped || undefined}>
                          {evidenceOf(claim)}
                        </div>
                      )}
                    </li>
                  </ViewTransition>
                ))}
              </ul>
            </ViewTransition>
          )}
          {pages > 1 && (
            <nav className="pager" aria-label="Pages">
              <span className="muted">
                {page} of {pages}
              </span>
              {page > 1 && (
                <Link className="button button-small" href={`${hrefTo(path, view, filter, page - 1)}#claims`}>
                  Previous
                  <LinkPending />
                </Link>
              )}
              {page < pages && (
                <Link className="button button-small" href={`${hrefTo(path, view, filter, page + 1)}#claims`}>
                  Next
                  <LinkPending />
                </Link>
              )}
            </nav>
          )}
        </div>
        {shown && (
          <section
            className="split-evidence"
            aria-label="Evidence"
            key={shown.id}
            tabIndex={0}
            data-still={shown.id === walkedTo || undefined}
            data-stamping={shown.id === stamped || undefined}
          >
            {evidenceOf(shown)}
          </section>
        )}
      </div>
      {fixes.length > 0 && <FixList claims={fixes} source={source} isPractice={isPractice} />}
    </section>
  );
}

const isOpenQuestion = ({ outcome, answer }: CaseClaim) => outcome === "CONTRADICTED" && !answer;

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
      {answer ? (
        <svg className="row-check" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 8.6l3.4 3.4L13 5" pathLength={1} />
        </svg>
      ) : (
        <ResultIcon result={result} />
      )}
      <span className="visually-hidden">
        {CLASSIFICATION[result].label}
        {answer && ", you answered"}:
      </span>
      {result === "contradicted" ? (
        <span className="row-text">
          <span className="row-title">{headlineOf(claim)}</span>
          {headlineOf(claim) !== titleOf(claim) && <span className="row-detail">{titleOf(claim)}</span>}
        </span>
      ) : (
        <span className="row-title mono">{headlineOf(claim)}</span>
      )}
      {verificationOf(claim) === "ai" && <span className="row-ai">AI</span>}
      {finding && result === "contradicted" && <SeverityTag severity={finding.severity} />}
    </button>
  );
}

function Empty({ path, view, isFiltered }: { path: string; view: View; isFiltered: boolean }) {
  return (
    <div className="panel empty">
      <p>{isFiltered ? "Nothing matches this search and these filters." : "There is nothing with this result."}</p>
      {!isFiltered && view !== "all" && (
        <Link className="button" href={hrefTo(path, "all")}>
          Show everything
        </Link>
      )}
    </div>
  );
}
