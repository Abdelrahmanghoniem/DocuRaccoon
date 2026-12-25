import { lineLabel } from "@/server/investigations/source-url";
import { inline } from "./as-code";
import type { CaseClaim } from "./claim";
import { PLAIN } from "./plain";

/** More than anyone fixes in one go, and few enough to send to the browser. */
export const FIX_LIMIT = 200;

const SEVERITIES = ["HIGH", "MEDIUM", "LOW"];
/** Results the user called wrong have no severity. They come last. */
const rankOf = ({ finding }: CaseClaim) => (finding ? SEVERITIES.indexOf(finding.severity) : SEVERITIES.length);

/** The stored list with the answers given since. The newest answer to a claim wins. */
export const toFixIn = (stored: CaseClaim[], changed: Record<string, CaseClaim>) =>
  [...stored.filter(({ id }) => !(id in changed)), ...Object.values(changed)]
    .filter(({ answer }) => answer === "DOCS_WRONG")
    .sort((a, b) => rankOf(a) - rankOf(b) || a.path.localeCompare(b.path) || a.startLine - b.startLine || a.id.localeCompare(b.id));

/** What the user confirmed as wrong, as a Markdown checklist for an issue. */
export const fixList = (claims: CaseClaim[]) =>
  claims
    .map(({ path, startLine, endLine, text, kind, finding }) =>
      [
        `- [ ] ${inline(lineLabel(path, startLine, endLine))}: ${inline(finding?.title ?? text)}`,
        finding && `  ${inline(finding.explanation)}`,
        `  ${PLAIN[kind].fix}`,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n");
