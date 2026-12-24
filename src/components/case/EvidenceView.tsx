import { CLASSIFICATION, classificationOf, confidenceIn, KIND_LABEL, VERIFICATION, verificationOf } from "@/case/classification";
import type { CaseClaim, CaseEvidence } from "@/case/claim";
import { highlight, numberedLines } from "@/case/highlight";
import { count } from "@/count";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import { ResultBadge, SeverityTag, VerificationBadge } from "./Badges";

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

/** A claim has no name of its own unless something was found. Then its own words are the title. */
export const titleOf = ({ finding, text }: CaseClaim) => finding?.title ?? text.replace(/\s+/g, " ").trim();

/** One claim with everything that is known about it. */
export function EvidenceView({ claim, source, children }: Props) {
  const { finding, kind } = claim;
  const result = classificationOf(claim);
  const by = verificationOf(claim);
  return (
    <article className="evidence">
      <header className="evidence-head">
        <p className="badges">
          <ResultBadge result={result} />
          <VerificationBadge by={by} />
          {finding && result === "contradicted" && <SeverityTag severity={finding.severity} />}
          {finding?.dismissedAt && <span className="badge badge-outline">Dismissed</span>}
        </p>
        <h3 className={finding ? undefined : "mono"}>{titleOf(claim)}</h3>
        <p>{finding?.explanation ?? CLASSIFICATION[result].meaning}</p>
      </header>
      <Comparison claim={claim} source={source} />
      <dl className="facts">
        <div>
          <dt>Verification</dt>
          <dd>
            {VERIFICATION[by].label}. {VERIFICATION[by].meaning}
          </dd>
        </div>
        <div>
          <dt>Confidence</dt>
          <dd>{confidenceIn(claim)}</dd>
        </div>
        <div>
          <dt>Claim type</dt>
          <dd>{KIND_LABEL[kind]}</dd>
        </div>
      </dl>
      {children}
    </article>
  );
}

/** What the docs say beside what the code does. A red string joins the two when they disagree. */
export function Comparison({ claim, source }: { claim: CaseClaim; source: Source }) {
  const { finding } = claim;
  const result = classificationOf(claim);
  const evidence = finding?.evidence ?? [];
  return (
    <div className="versus-frame">
      <div className="versus" data-result={result}>
        <section className="side">
          <p className="side-title">
            Expected <span>the docs say</span>
          </p>
          <Excerpt source={source} {...claim} about={finding?.title} />
        </section>
        <section className="side">
          <p className="side-title">
            Actual <span>{result === "contradicted" ? "the code says" : "what was found"}</span>
          </p>
          {evidence.length === 0 && <NoExcerpt claim={claim} />}
          {evidence.map((item) => (
            <EvidenceItem key={item.id} item={item} claim={claim} source={source} />
          ))}
        </section>
      </div>
    </div>
  );
}

function NoExcerpt({ claim }: { claim: CaseClaim }) {
  const { outcome, kind } = claim;
  if (outcome === "CONSISTENT") {
    return (
      <p className="absence">
        <strong>{kind === "BEHAVIOR" ? "The AI found that the code agrees" : "A rule found a match"}</strong>
        Code lines are kept only for contradictions and open questions, so there are none to show here.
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
  return (
    <p className="absence">
      <strong>No match found</strong>
      Searched {count(filesSearched ?? 0, "file")} for <span className="mono">{searchedFor}</span>.{" "}
      {claim.outcome === "CONTRADICTED"
        ? "Every file that could hold it was read, which is why a rule may call this a contradiction."
        : "That alone does not prove it is missing."}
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

/** Where the implementation was looked at, in a few words. */
export function foundAt({ finding, outcome }: CaseClaim): string {
  const [first] = [...(finding?.evidence ?? [])].sort((a, b) => Number(b.path !== null) - Number(a.path !== null));
  if (first?.path && first.startLine) return lineLabel(first.path, first.startLine, first.endLine ?? first.startLine);
  if (first) return `no match in ${count(first.filesSearched ?? 0, "file")}`;
  if (outcome === "CONSISTENT") return "matches the code";
  return outcome === "INCONCLUSIVE" ? "no deciding code" : "not reviewed";
}
