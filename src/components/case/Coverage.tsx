import Link from "next/link";
import { CLASSIFICATION, VERIFICATION } from "@/case/classification";
import { count } from "@/count";
import { ResultBadge, VerificationBadge } from "./Badges";

interface Props {
  claims: number;
  docsRead: number;
  filesRead: number;
  filesSkipped: number;
  /** What the AI did and did not look at. */
  prose?: string;
}

/** What was inspected, and what the words in this report mean. */
export function Coverage({ claims, docsRead, filesRead, filesSkipped, prose }: Props) {
  return (
    <section className="coverage" aria-label="How this was checked">
      <p>
        Rules checked {count(claims, "statement")} in {count(docsRead, "document")} against {count(filesRead, "file")}.
        {filesSkipped > 0 && ` ${count(filesSkipped, "file")} could not be read.`} {prose}
      </p>
      <p>
        A mismatch can still be a false alarm, and some mistakes stay unseen. <Link href="/accuracy">See how often we were right in tests</Link>
      </p>
      <details>
        <summary>How to read the results</summary>
        <Legend />
      </details>
    </section>
  );
}

function Legend() {
  return (
    <div className="legend">
      <dl>
        {(["contradicted", "consistent", "inconclusive"] as const).map((result) => (
          <div key={result}>
            <dt>
              <ResultBadge result={result} />
            </dt>
            <dd>{CLASSIFICATION[result].meaning}</dd>
          </div>
        ))}
      </dl>
      <dl>
        {(["rule", "ai", "none"] as const).map((by) => (
          <div key={by}>
            <dt>
              <VerificationBadge by={by} />
            </dt>
            <dd>{VERIFICATION[by].meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
