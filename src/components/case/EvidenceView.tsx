import { CLASSIFICATION, classificationOf, confidenceIn, KIND_LABEL, VERIFICATION, verificationOf } from "@/case/classification";
import type { CaseClaim, CaseEvidence } from "@/case/claim";
import { highlight, numberedLines } from "@/case/highlight";
import { headlineOf, PLAIN, titleOf } from "@/case/plain";
import { count } from "@/count";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import { ResultBadge, SeverityTag, Stamp, VerificationBadge } from "./Badges";

export interface Source {
  fullName: string;
  commitSha: string;
  /** Where the investigated project starts, when it is a folder of a larger repository. */
  folder?: string;
}

interface Props {
  claim: CaseClaim;
  source: Source;
  /** What the user can do about it. */
  children?: React.ReactNode;
}

/** One claim, in the order its readers need it: what it means, how to see it, how to fix it, and then the details. */
export function EvidenceView({ claim, source, children }: Props) {
  const { finding, kind } = claim;
  const result = classificationOf(claim);
  const by = verificationOf(claim);
  const isContradicted = result === "contradicted";
  // A rule's mismatch is plain from the two sides. What an AI means, or why nothing was settled, needs words.
  const saysWhy = finding && (kind === "BEHAVIOR" || !isContradicted);
  return (
    <article className="evidence">
      <header className="evidence-head">
        <p className="badges">
          <ResultBadge result={result} />
          {by !== "none" && <VerificationBadge by={by} />}
          {finding && isContradicted && <SeverityTag severity={finding.severity} />}
        </p>
        {/* Without a mismatch, the title is the line of the docs that stands right below. */}
        <h3 className={isContradicted ? undefined : "visually-hidden"}>{headlineOf(claim)}</h3>
        {isContradicted && <p>{PLAIN[kind].matters}</p>}
        {saysWhy && <p>{finding.explanation}</p>}
      </header>
      <Comparison claim={claim} source={source} />
      {(isContradicted || claim.answer === "DOCS_WRONG") && (
        <div className="next-steps">
          <p>
            <strong>See it yourself</strong> {PLAIN[kind].check}
          </p>
          <p>
            <strong>Put it right</strong> {PLAIN[kind].fix}
          </p>
        </div>
      )}
      {children}
      <details className="more">
        <summary>Technical details</summary>
        {isContradicted && <p className="mono">{titleOf(claim)}</p>}
        {!saysWhy && <p>{finding?.explanation ?? CLASSIFICATION[result].meaning}</p>}
        <p>
          <strong>{VERIFICATION[by].label}.</strong> {VERIFICATION[by].meaning} {confidenceIn(claim)}
        </p>
        <p className="muted">Type of statement: {KIND_LABEL[kind]}</p>
      </details>
    </article>
  );
}

/** What the docs say beside what the code does. A coral thread joins the two when they disagree. */
export function Comparison({ claim, source }: { claim: CaseClaim; source: Source }) {
  const { finding } = claim;
  const result = classificationOf(claim);
  return (
    <div className="versus-frame">
      <div className="versus" data-result={result}>
        <section className="side side-docs">
          <p className="side-title">
            The docs say <Stamp claim={claim} />
          </p>
          <Excerpt source={source} {...claim} about={finding?.title} />
        </section>
        <section className="side">
          <p className="side-title">
            {result === "contradicted" ? "The code says" : "What we found"}
          </p>
          <CodeSide claim={claim} source={source} />
        </section>
      </div>
    </div>
  );
}

/** What the code does, or why there is nothing to show. */
export function CodeSide({ claim, source, limit }: { claim: CaseClaim; source: Source; limit?: number }) {
  const evidence = claim.finding?.evidence ?? [];
  if (evidence.length === 0) return <NoExcerpt claim={claim} />;
  return evidence.slice(0, limit).map((item) => <EvidenceItem key={item.id} item={item} claim={claim} source={source} />);
}

function NoExcerpt({ claim }: { claim: CaseClaim }) {
  const { outcome, kind } = claim;
  if (outcome === "CONSISTENT") {
    return (
      <p className="absence">
        <strong>{kind === "BEHAVIOR" ? "The AI found that the code agrees" : "A rule found a match"}</strong>
        Its lines are kept only when something is off.
      </p>
    );
  }
  if (outcome === "INCONCLUSIVE") {
    return (
      <p className="absence">
        <strong>No code settles this</strong>
        No line in the repository proves or disproves it.
      </p>
    );
  }
  return (
    <p className="absence">
      <strong>Not reviewed</strong>
      Nothing was compared with this statement.
    </p>
  );
}

function EvidenceItem({ item, claim, source }: { item: CaseEvidence; claim: CaseClaim; source: Source }) {
  const { path, startLine, endLine, excerpt, searchedFor, filesSearched } = item;
  if (path && startLine && excerpt !== null) {
    return <Excerpt source={source} path={path} startLine={startLine} endLine={endLine ?? startLine} text={excerpt} about={claim.finding?.explanation} />;
  }
  const isMissing = claim.outcome === "CONTRADICTED";
  return (
    <p className="absence">
      <strong>{isMissing ? "It is not there" : "We did not find it"}</strong>
      Looked in {count(filesSearched ?? 0, "file")} for <span className="mono">{searchedFor}</span>.
      {!isMissing && " That does not prove it is missing."}
    </p>
  );
}

interface ExcerptProps {
  source: Source;
  path: string;
  startLine: number;
  endLine: number;
  text: string;
  /** The sentence whose code-like words are marked in the excerpt. */
  about?: string;
}

function Excerpt({ source, path, startLine, endLine, text, about = "" }: ExcerptProps) {
  return (
    <figure className="excerpt">
      <figcaption>
        <a className="mono" href={sourceUrl(source, `${source.folder ?? ""}${path}`, startLine, endLine)} target="_blank" rel="noreferrer">
          {lineLabel(path, startLine, endLine)}
          <span className="visually-hidden"> on GitHub, opens in a new tab</span>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M4 2h6v6M10 2L3 9" />
          </svg>
        </a>
      </figcaption>
      <pre>
        <code>
          {numberedLines(text, startLine, endLine).map(({ number, text: line }, index) => (
            <span className="line" key={index}>
              {number !== undefined && <span className="line-number" data-line={number} />}
              <span>{highlight(line, about).map((piece, i) => (piece.isMarked ? <mark key={i}>{piece.text}</mark> : piece.text))}{"\n"}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
