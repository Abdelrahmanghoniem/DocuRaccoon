import Link from "next/link";
import type { View } from "@/server/investigations/case-file";
import type { CaseClaim } from "./claim";
import { ClaimCard, type Source } from "./ClaimCard";

const VIEW_LABEL: Record<View, string> = {
  contradicted: "Contradicted",
  inconclusive: "Inconclusive",
  consistent: "Consistent",
  "not-reviewed": "Not reviewed",
  dismissed: "Dismissed",
};
const VIEWS = Object.keys(VIEW_LABEL) as View[];

interface Props {
  /** The address of the page that shows the case. */
  path: string;
  source: Source;
  totals: Record<View, number>;
  view: View;
  result: { claims: CaseClaim[]; page: number; pages: number; total: number };
  canDismiss?: boolean;
}

export function ClaimList({ path, source, totals, view, result, canDismiss = false }: Props) {
  const { claims, page, pages, total } = result;
  const linkTo = (target: View, number = 1) => `${path}?view=${target}${number > 1 ? `&page=${number}` : ""}`;
  return (
    <section className="stack stack-wide">
      <nav className="tabs" aria-label="Claims by outcome">
        {VIEWS.map((item) => (
          <Link key={item} href={linkTo(item)} aria-current={item === view ? "page" : undefined} scroll={false}>
            {VIEW_LABEL[item]} <span className="mono">{totals[item]}</span>
          </Link>
        ))}
      </nav>
      {/* Receives the focus when a card is dismissed and its button disappears. */}
      <h2 id="claims" tabIndex={-1}>
        {VIEW_LABEL[view]}: {total}
        {pages > 1 && <span className="muted">, page {page} of {pages}</span>}
      </h2>
      {claims.length === 0 ? (
        <p className="sheet">{emptyText(totals, view)}</p>
      ) : (
        <ul className="claims">
          {claims.map((claim) => (
            <ClaimCard key={claim.id} claim={claim} source={source} canDismiss={canDismiss} />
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

function emptyText(totals: Record<View, number>, view: View): string {
  if (view !== "contradicted") return "Nothing here.";
  if (totals.dismissed > 0) return "Every contradiction in this case was dismissed.";
  if (totals.consistent + totals.inconclusive === 0) return "Nothing in the docs could be checked against the code.";
  return "Nothing that was checked disagrees with the code. That does not prove the rest of the docs right.";
}
