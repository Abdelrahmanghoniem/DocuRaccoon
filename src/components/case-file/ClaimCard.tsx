import { ActionButton } from "@/components/ActionButton";
import { count } from "@/count";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import type { CaseClaim, CaseEvidence, CaseFinding } from "./claim";

export interface Source {
  fullName: string;
  commitSha: string;
  /** Where the investigated project starts, when it is a folder of a larger repository. */
  folder?: string;
}

const SEVERITY_LABEL = { HIGH: "High severity", MEDIUM: "Medium severity", LOW: "Low severity" };

/** How sure we are, and who says so. Always in words, so an AI opinion never passes for proof. */
function basisOf({ kind, outcome, finding }: CaseClaim): { label: string; look: string } {
  if (outcome === "NOT_REVIEWED" || outcome === "PENDING") return { label: "Not reviewed", look: "open" };
  const isAi = kind === "BEHAVIOR";
  if (outcome === "CONSISTENT") {
    return isAi ? { label: "Apparently consistent, AI judgment", look: "likely" } : { label: "Consistent, checked by rule", look: "consistent" };
  }
  if (outcome === "INCONCLUSIVE") return { label: isAi ? "Inconclusive, AI judgment" : "Inconclusive, checked by rule", look: "open" };
  return finding?.verdict === "VERIFIED" ? { label: "Verified by rule", look: "verified" } : { label: "Likely, AI judgment", look: "likely" };
}

interface Props {
  claim: CaseClaim;
  source: Source;
  canDismiss: boolean;
}

/** What the docs say beside what the code says. */
export function ClaimCard({ claim, source, canDismiss }: Props) {
  const { outcome, finding } = claim;
  const docs = <Excerpt label="The docs say" source={source} {...claim} />;
  const basis = basisOf(claim);
  const stamp = <span className={`stamp stamp-${basis.look}`}>{basis.label}</span>;
  if (!finding) {
    return (
      <li className="sheet claim">
        {docs}
        <p className="stamps">{stamp}</p>
      </li>
    );
  }
  const isContradiction = outcome === "CONTRADICTED";
  return (
    <li className="sheet claim">
      <h3>{finding.title}</h3>
      <p className="stamps">
        {stamp}
        {isContradiction && <span>{SEVERITY_LABEL[finding.severity]}</span>}
      </p>
      <p>{finding.explanation}</p>
      <div className={finding.evidence.length > 0 ? "versus" : undefined}>
        {docs}
        {finding.evidence.length > 0 && (
          <div className="versus-evidence">
            {finding.evidence.map((item) => (
              <EvidenceItem key={item.id} item={item} source={source} />
            ))}
          </div>
        )}
      </div>
      {isContradiction && canDismiss && <Dismissal finding={finding} />}
    </li>
  );
}

function Dismissal({ finding }: { finding: CaseFinding }) {
  const isDismissed = finding.dismissedAt !== null;
  const text = isDismissed ? "Restore" : "Dismiss";
  return (
    <ActionButton
      url={`/api/findings/${finding.id}/dismissal`}
      method={isDismissed ? "DELETE" : "POST"}
      busyLabel={isDismissed ? "Restoring" : "Dismissing"}
      label={`${text}: ${finding.title}`}
      focusAfter="claims"
    >
      {text}
    </ActionButton>
  );
}

function EvidenceItem({ item, source }: { item: CaseEvidence; source: Source }) {
  const { path, startLine, endLine, excerpt } = item;
  if (path && startLine && excerpt !== null) {
    return <Excerpt label="The code says" isCode source={source} path={path} startLine={startLine} endLine={endLine ?? startLine} text={excerpt} />;
  }
  return (
    <p className="absence">
      <strong>Missing from the code</strong>
      Searched {count(item.filesSearched ?? 0, "file")} for {item.searchedFor}. No match.
    </p>
  );
}

interface ExcerptProps {
  label: string;
  isCode?: boolean;
  source: Source;
  path: string;
  startLine: number;
  endLine: number;
  text: string;
}

function Excerpt({ label, isCode, source, path, startLine, endLine, text }: ExcerptProps) {
  return (
    <figure className={isCode ? "excerpt excerpt-code" : "excerpt"}>
      <figcaption>
        <strong>{label}</strong>
        <a className="mono" href={sourceUrl(source, `${source.folder ?? ""}${path}`, startLine, endLine)} target="_blank" rel="noreferrer">
          {lineLabel(path, startLine, endLine)}
        </a>
      </figcaption>
      <pre>
        <code>{text}</code>
      </pre>
    </figure>
  );
}
