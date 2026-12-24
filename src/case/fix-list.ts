import { lineLabel } from "@/server/investigations/source-url";
import { inline } from "./as-code";
import type { CaseClaim } from "./claim";
import { PLAIN } from "./plain";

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
