"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { CLASSIFICATION, classificationOf, verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { hrefTo, isFiltering, totalOf, type Filter, type Totals, type View } from "@/case/filter";
import { ActionButton } from "@/components/ActionButton";
import { lineLabel } from "@/server/investigations/source-url";
import { ResultBadge, ResultIcon, SeverityTag, VerificationBadge } from "./Badges";
import { EvidenceView, foundAt, titleOf, type Source } from "./EvidenceView";
import { FilterBar } from "./FilterBar";

/** Wide enough for the evidence beside the list. Keep it the same as in globals.css. */
const SPLIT = "(min-width: 64rem)";
const RESULTS = ["contradicted", "consistent", "inconclusive"] as const;
const VIEW_LABEL: Record<View, string> = {
  all: "All findings",
  contradicted: CLASSIFICATION.contradicted.label,
  consistent: CLASSIFICATION.consistent.label,
  inconclusive: CLASSIFICATION.inconclusive.label,
  "not-reviewed": "Not reviewed",
  dismissed: "Dismissed",
};

interface Props {
  /** The address of the page that shows the case. */
  path: string;
  source: Source;
  totals: Totals;
  view: View;
  filter: Filter;
  result: { claims: CaseClaim[]; page: number; pages: number; total: number };
  canDismiss?: boolean;
  /** The finding a shared link points at. */
  initialClaim?: string;
}

/** The findings of a case: numbers, filters, the list, and the evidence of the selected one. */
export function CaseExplorer({ path, source, totals, view, filter, result, canDismiss = false, initialClaim }: Props) {
  const { claims, page, pages, total } = result;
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

  const evidenceOf = (claim: CaseClaim) => (
    <EvidenceView claim={claim} source={source}>
      {canDismiss && claim.outcome === "CONTRADICTED" && claim.finding && <Dismissal finding={claim.finding} />}
    </EvidenceView>
  );
  const views: View[] = ["all", ...RESULTS, ...(totals.dismissed > 0 || view === "dismissed" ? (["dismissed"] as const) : [])];
  const inView = totalOf(totals, view);
  return (
    <section className="explorer">
      <nav className="tiles" aria-label="Findings by result">
        {views.map((item) => (
          <Link
            key={item}
            className="tile"
            data-view={item}
            href={hrefTo(path, item, item === "consistent" || item === "inconclusive" ? { ...filter, severity: undefined } : filter)}
            aria-current={item === view ? "page" : undefined}
            scroll={false}
          >
            <span className="tile-number">{totalOf(totals, item)}</span>
            <span className="tile-label">
              {RESULTS.map((name) => name === item && <ResultIcon key={name} result={name} />)}
              {VIEW_LABEL[item]}
            </span>
          </Link>
        ))}
      </nav>
      <FilterBar path={path} view={view} filter={filter} />
      <div className="split">
        <div className="list">
          {/* Receives the focus when a finding is dismissed and its button disappears. */}
          <h2 id="claims" tabIndex={-1} role="status">
            {isFiltering(filter) ? `${total} of ${inView} match` : `${VIEW_LABEL[view]}: ${total}`}
            {pages > 1 && <span className="muted">, page {page} of {pages}</span>}
          </h2>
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
            <nav className="actions" aria-label="Pages">
              {page > 1 && (
                <Link className="button" href={`${hrefTo(path, view, filter, page - 1)}#claims`}>
                  Previous
                </Link>
              )}
              {page < pages && (
                <Link className="button" href={`${hrefTo(path, view, filter, page + 1)}#claims`}>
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

function Row({ claim, isShown, isOpen, onOpen }: RowProps) {
  const { finding, path, startLine, endLine } = claim;
  const result = classificationOf(claim);
  return (
    <button type="button" id={`finding-${claim.id}`} className="row-button" data-shown={isShown || undefined} aria-expanded={isOpen} onClick={onOpen}>
      <span className="badges">
        <ResultBadge result={result} />
        <VerificationBadge by={verificationOf(claim)} />
        {finding && result === "contradicted" && <SeverityTag severity={finding.severity} />}
      </span>
      <span className={finding ? "row-title" : "row-title mono"}>{titleOf(claim)}</span>
      {finding && <span className="row-text">{finding.explanation}</span>}
      <span className="row-sources mono">
        <span>{lineLabel(path, startLine, endLine)}</span>
        <span className="visually-hidden">compared with</span>
        <span aria-hidden="true">→</span>
        <span>{foundAt(claim)}</span>
      </span>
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

function Dismissal({ finding }: { finding: NonNullable<CaseClaim["finding"]> }) {
  const isDismissed = finding.dismissedAt !== null;
  const text = isDismissed ? "Restore" : "Dismiss";
  return (
    <div className="dismissal">
      <ActionButton
        url={`/api/findings/${finding.id}/dismissal`}
        method={isDismissed ? "DELETE" : "POST"}
        busyLabel={isDismissed ? "Restoring" : "Dismissing"}
        label={`${text}: ${finding.title}`}
        focusAfter="claims"
      >
        {text}
      </ActionButton>
      <p className="muted">
        {isDismissed ? "Counts as a contradiction again, in every case of this repository." : "Not a problem? It stays dismissed in later cases until the docs or the code change."}
      </p>
    </div>
  );
}

