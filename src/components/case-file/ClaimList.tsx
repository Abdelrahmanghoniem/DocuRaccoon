import Link from "next/link";
import type { listClaims, View } from "@/server/investigations/case-file";
import type { Case } from "./CaseSummary";
import { ClaimCard } from "./ClaimCard";

const VIEW_LABEL: Record<View, string> = {
  contradicted: "Contradicted",
  inconclusive: "Inconclusive",
  consistent: "Consistent",
  "not-reviewed": "Not reviewed",
  dismissed: "Dismissed",
};
const VIEWS = Object.keys(VIEW_LABEL) as View[];

interface Props {
  investigation: Case;
  view: View;
  result: Awaited<ReturnType<typeof listClaims>>;
}

export function ClaimList({ investigation, view, result }: Props) {
  const { id, repository, commitSha, counts, aiCounts } = investigation;
  const { claims, page, pages, total } = result;
  const linkTo = (target: View, number = 1) => `/cases/${id}?view=${target}${number > 1 ? `&page=${number}` : ""}`;
  return (
    <section className="stack">
      <nav className="tabs" aria-label="Claims by outcome">
        {VIEWS.map((item) => (
          <Link key={item} href={linkTo(item)} aria-current={item === view ? "page" : undefined} scroll={false}>
            {VIEW_LABEL[item]} <span className="mono">{counts[item] + aiCounts[item]}</span>
          </Link>
        ))}
      </nav>
      {/* Receives the focus when a card is dismissed and its button disappears. */}
      <h2 id="claims" tabIndex={-1}>
        {VIEW_LABEL[view]}: {total}
        {pages > 1 && <span className="muted">, page {page} of {pages}</span>}
      </h2>
      {claims.length === 0 ? (
        <p className="muted">{emptyText(investigation, view)}</p>
      ) : (
        <ul className="case-list">
          {claims.map((claim) => (
            <ClaimCard key={claim.id} claim={claim} source={{ fullName: repository.fullName, commitSha }} />
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="actions" aria-label="Pages">
          {page > 1 && (
            <Link className="button" href={linkTo(view, page - 1)}>
              Previous page
            </Link>
          )}
          {page < pages && (
            <Link className="button" href={linkTo(view, page + 1)}>
              Next page
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}

function emptyText({ counts, aiCounts }: Case, view: View): string {
  if (view !== "contradicted") return "Nothing here.";
  const sum = (item: View) => counts[item] + aiCounts[item];
  if (sum("dismissed") > 0) return "Every contradiction in this case was dismissed.";
  if (sum("consistent") + sum("inconclusive") === 0) return "Nothing in the docs could be checked against the code.";
  return "Nothing that was checked disagrees with the code. That does not prove the rest of the docs right.";
}
