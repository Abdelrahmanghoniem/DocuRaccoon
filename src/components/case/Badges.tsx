import { CLASSIFICATION, SEVERITY_LABEL, VERIFICATION, type Classification, type Verification } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";

const SHAPES: Record<Classification, string> = {
  contradicted: "M4.5 4.5l7 7M11.5 4.5l-7 7",
  consistent: "M3.8 8.4l2.8 2.8 5.6-6",
  inconclusive: "M4 8h8",
};

/** A shape as well as a color, so the result does not depend on telling colors apart. */
export function ResultIcon({ result }: { result: Classification }) {
  return (
    <svg className="result-icon" data-result={result} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" />
      <path d={SHAPES[result]} />
    </svg>
  );
}

export function ResultBadge({ result }: { result: Classification }) {
  return (
    <span className="badge" data-result={result}>
      <ResultIcon result={result} />
      {CLASSIFICATION[result].label}
    </span>
  );
}

export function VerificationBadge({ by }: { by: Verification }) {
  return (
    <span className="badge badge-outline" data-by={by}>
      {VERIFICATION[by].label}
    </span>
  );
}

export function SeverityTag({ severity }: { severity: keyof typeof SEVERITY_LABEL }) {
  return (
    <span className="severity" data-severity={severity}>
      <span className="severity-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {SEVERITY_LABEL[severity]}
      <span className="visually-hidden"> severity</span>
    </span>
  );
}

/** What the user said, stamped beside the result. It never replaces it. */
export function Stamp({ claim: { answer, outcome } }: { claim: CaseClaim }) {
  if (!answer) return null;
  const isWrong = answer === "DOCS_WRONG";
  const text = outcome === "CONTRADICTED" ? (isWrong ? "Needs fixing" : "False alarm") : isWrong ? "Docs are wrong" : "Docs are right";
  return (
    <span className="stamp" data-answer={answer}>
      <span className="visually-hidden">You said: </span>
      {text}
    </span>
  );
}
