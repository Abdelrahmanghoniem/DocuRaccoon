import { join } from "node:path";
import type { CaseClaim } from "../src/components/case-file/claim";
import { investigate } from "../src/engine/investigate";
import { loadSnapshot } from "./load";

const SEVERITIES = ["HIGH", "MEDIUM", "LOW"];
const rank = ({ finding }: CaseClaim) => (finding ? SEVERITIES.indexOf(finding.severity) : SEVERITIES.length);

/** Runs the engine on the sample repository and shapes the result like a stored case. */
export function buildDemoCase() {
  const { results, coverage } = investigate(loadSnapshot(join(import.meta.dirname, "cases", "next-service", "repo")));
  const claims = results.map(({ claim, outcome, finding }, index): CaseClaim => {
    const { kind, text, path, startLine, endLine } = claim;
    const id = `claim-${index + 1}`;
    return {
      id,
      kind,
      outcome,
      text,
      path,
      startLine,
      endLine,
      finding: finding
        ? {
            id: `${id}-finding`,
            verdict: finding.verdict,
            severity: finding.severity,
            title: finding.title,
            explanation: finding.explanation,
            dismissedAt: null,
            evidence: finding.evidence.map((item, number) => ({
              id: `${id}-evidence-${number + 1}`,
              path: item.kind === "EXCERPT" ? item.path : null,
              startLine: item.kind === "EXCERPT" ? item.startLine : null,
              endLine: item.kind === "EXCERPT" ? item.endLine : null,
              excerpt: item.kind === "EXCERPT" ? item.excerpt : null,
              searchedFor: item.kind === "ABSENCE" ? item.searchedFor : null,
              filesSearched: item.kind === "ABSENCE" ? item.filesSearched : null,
            })),
          }
        : null,
    };
  });
  return { ...coverage, claims: claims.sort((a, b) => rank(a) - rank(b)) };
}
