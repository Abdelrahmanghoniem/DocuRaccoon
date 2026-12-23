import { ActionButton } from "@/components/ActionButton";
import type { listClaims } from "@/server/investigations/case-file";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import { count } from "@/count";

type Claim = Awaited<ReturnType<typeof listClaims>>["claims"][number];
type Finding = NonNullable<Claim["finding"]>;
interface Source {
  fullName: string;
  commitSha: string;
}

const SEVERITY_LABEL = { HIGH: "High severity", MEDIUM: "Medium severity", LOW: "Low severity" };

/** How sure we are, and who says so. Always in words, so an AI opinion never passes for proof. */
function basisOf({ kind, outcome, finding }: Claim): string {
  if (outcome === "NOT_REVIEWED" || outcome === "PENDING") return "Not reviewed";
  const isAi = kind === "BEHAVIOR";
  if (outcome === "CONSISTENT") return isAi ? "Apparently consistent, AI judgment" : "Consistent, checked by rule";
  if (outcome === "INCONCLUSIVE") return isAi ? "Inconclusive, AI judgment" : "Inconclusive, checked by rule";
  return finding?.verdict === "VERIFIED" ? "Verified by rule" : "Likely, AI judgment";
}

/** What the docs say beside what the code says. */
export function ClaimCard({ claim, source }: { claim: Claim; source: Source }) {
  const { outcome, finding } = claim;
  const docs = <Excerpt label="The docs say" source={source} {...claim} />;
  const basis = <span className="tag">{basisOf(claim)}</span>;
  if (!finding) {
    return (
      <li className="panel stack">
        {docs}
        {basis}
      </li>
    );
  }
  const isContradiction = outcome === "CONTRADICTED";
  return (
    <li className="panel stack">
      <h3>{finding.title}</h3>
      <p className="tags">
        {basis}
        {isContradiction && <span className="tag">{SEVERITY_LABEL[finding.severity]}</span>}
      </p>
      <p>{finding.explanation}</p>
      <div className={finding.evidence.length > 0 ? "versus" : undefined}>
        {docs}
        {finding.evidence.length > 0 && (
          <div className="stack">
            {finding.evidence.map((item) => (
              <EvidenceItem key={item.id} item={item} source={source} />
            ))}
          </div>
        )}
      </div>
      {isContradiction && <Dismissal finding={finding} />}
    </li>
  );
}

function Dismissal({ finding }: { finding: Finding }) {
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

function EvidenceItem({ item, source }: { item: Finding["evidence"][number]; source: Source }) {
  const { path, startLine, endLine, excerpt } = item;
  if (path && startLine && excerpt !== null) {
    return <Excerpt label="The code says" source={source} path={path} startLine={startLine} endLine={endLine ?? startLine} text={excerpt} />;
  }
  return (
    <p className="muted wrap">
      Searched {count(item.filesSearched ?? 0, "file")} for {item.searchedFor}. No match.
    </p>
  );
}

interface ExcerptProps {
  label: string;
  source: Source;
  path: string;
  startLine: number;
  endLine: number;
  text: string;
}

function Excerpt({ label, source, path, startLine, endLine, text }: ExcerptProps) {
  return (
    <figure className="excerpt">
      <figcaption>
        {label}{" "}
        <a className="mono" href={sourceUrl(source, path, startLine, endLine)} target="_blank" rel="noreferrer">
          {lineLabel(path, startLine, endLine)}
        </a>
      </figcaption>
      <pre>
        <code>{text}</code>
      </pre>
    </figure>
  );
}
