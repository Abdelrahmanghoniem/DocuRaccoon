import { KIND_LABEL, SEVERITY_LABEL, verificationOf, type Verification } from "./classification";
import type { CaseClaim } from "./claim";

/** How many findings a list shows at a time. Fits on a screen, so nobody has to scroll through a long list. */
export const PAGE_SIZE = 12;

/** How claims are counted. "Contradicted" leaves out "dismissed": what the user called a false alarm. */
export type Outcome = "contradicted" | "inconclusive" | "not-reviewed" | "consistent" | "dismissed";

/** What each view lists, in this order. "all" leaves out what the user dismissed. */
export const VIEWS = {
  all: ["contradicted", "inconclusive", "not-reviewed", "consistent"],
  contradicted: ["contradicted"],
  consistent: ["consistent"],
  inconclusive: ["inconclusive", "not-reviewed"],
  "not-reviewed": ["not-reviewed"],
  dismissed: ["dismissed"],
} as const satisfies Record<string, readonly Outcome[]>;
export type View = keyof typeof VIEWS;

export interface Filter {
  query?: string;
  severity?: keyof typeof SEVERITY_LABEL;
  kind?: CaseClaim["kind"];
  verification?: Verification;
}

export type Totals = Record<Outcome, number>;
export const totalOf = (totals: Totals, view: View) => VIEWS[view].reduce((sum, outcome) => sum + totals[outcome], 0);

/** The tabs of a case. One with nothing in it leads nowhere, so it is there only while it is open. */
export const tabsOf = (totals: Totals, view: View): View[] =>
  (["all", "contradicted", "consistent", "inconclusive", "dismissed"] as const).filter(
    (item) => item === "all" || item === view || totalOf(totals, item) > 0,
  );

/** A list that fits on one page needs no search. A filter that is on must stay visible, or nobody could turn it off. */
export const needsFilters = (totals: Totals, view: View, filter: Filter) => totalOf(totals, view) > PAGE_SIZE || isFiltering(filter);

type Query = Record<string, string | string[] | undefined>;

const LONGEST_QUERY = 100;
const VERIFICATIONS: Record<Verification, true> = { rule: true, ai: true, none: true };
const pick = <T extends object>(options: T, value: unknown) =>
  typeof value === "string" && Object.hasOwn(options, value) ? (value as keyof T & string) : undefined;

/** Reads the address of a case page. Anything it does not know is ignored. */
export function readQuery(query: Query, totals: Totals): { view: View; filter: Filter; page: number } {
  // Postgres cannot store a zero character, so nothing can contain one.
  const text = typeof query.q === "string" ? query.q.replaceAll("\0", "").trim().slice(0, LONGEST_QUERY) : "";
  return {
    view: pick(VIEWS, query.view) ?? (totals.contradicted > 0 ? "contradicted" : "all"),
    filter: {
      query: text || undefined,
      severity: pick(SEVERITY_LABEL, query.severity),
      kind: pick(KIND_LABEL, query.kind),
      verification: pick(VERIFICATIONS, query.method),
    },
    page: Number(query.page) || 1,
  };
}

export function hrefTo(path: string, view: View, { query, severity, kind, verification }: Filter = {}, page = 1): string {
  const entries = { view, q: query, severity, kind, method: verification, page: page > 1 ? String(page) : undefined };
  const params = new URLSearchParams(Object.entries(entries).filter((entry): entry is [string, string] => Boolean(entry[1])));
  return `${path}?${params}`;
}

export const isFiltering = (filter: Filter) => Object.values(filter).some(Boolean);

export function outcomeOf({ outcome, answer }: Pick<CaseClaim, "outcome" | "answer">): Outcome {
  if (outcome === "CONTRADICTED") return answer === "DOCS_RIGHT" ? "dismissed" : "contradicted";
  if (outcome === "CONSISTENT") return "consistent";
  return outcome === "INCONCLUSIVE" ? "inconclusive" : "not-reviewed";
}

/** The same filter as the database query in case-file.ts, for claims that are not in a database. */
export function matches(claim: CaseClaim, { query, severity, kind, verification }: Filter): boolean {
  const { finding } = claim;
  if (severity && !(claim.outcome === "CONTRADICTED" && finding?.severity === severity)) return false;
  if (kind && claim.kind !== kind) return false;
  if (verification && verificationOf(claim) !== verification) return false;
  if (!query) return true;
  const texts = [claim.text, claim.path, finding?.title, finding?.explanation, ...(finding?.evidence ?? []).map(({ path }) => path)];
  return texts.some((text) => text?.toLowerCase().includes(query.toLowerCase()));
}

export const selectClaims = (claims: CaseClaim[], view: View, filter: Filter): CaseClaim[] =>
  VIEWS[view].flatMap((outcome) => claims.filter((claim) => outcomeOf(claim) === outcome && matches(claim, filter)));
