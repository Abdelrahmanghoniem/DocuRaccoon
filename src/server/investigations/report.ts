import "server-only";
import { block, inline } from "@/case/as-code";
import { SEVERITY_LABEL, VERIFICATION, verificationOf } from "@/case/classification";
import { count } from "@/count";
import type { Report } from "./case-file";
import { proseCoverage } from "./prose-coverage";
import { lineLabel, sourceUrl } from "./source-url";

type Counts = Report["counts"];
const countLine = (method: string, counts: Counts) =>
  `| ${method} | ${counts.contradicted} | ${counts.inconclusive} | ${counts.consistent} | ${counts["not-reviewed"]} | ${counts.dismissed} |`;

/** A finished case as one Markdown file. */
export function toMarkdown(report: Report): string {
  const { repository, commitSha, counts, aiCounts, contradictions, docsRead, filesRead, filesSkipped, aiModel, finishedAt } = report;
  const source = { fullName: repository.fullName, commitSha };
  const link = (path: string, start: number, end: number) =>
    `[${inline(lineLabel(path, start, end))}](${sourceUrl(source, path, start, end)})`;
  const total = counts.contradicted + aiCounts.contradicted;
  const prose = proseCoverage(report);

  const sections = [
    "# Documentation report",
    `Repository: ${inline(repository.fullName)}  \nCommit: ${inline(commitSha)}  \nFinished: ${finishedAt?.toISOString() ?? "unknown"}`,
    report.status === "PARTIAL" &&
      "**This case is only partly reviewed.** Some statements were not checked. They may or may not be right.",
    `Read ${count(docsRead ?? 0, "document")} and ${count(filesRead ?? 0, "file")}. ${count(filesSkipped ?? 0, "file")} could not be read.`,
    prose.summary,
    prose.gap,
    [
      "| Checked by | Contradicted | Inconclusive | Consistent | Not reviewed | False alarms |",
      "|---|---|---|---|---|---|",
      countLine("Rules", counts),
      countLine(aiModel ? `AI (${inline(aiModel)})` : "AI", aiCounts),
    ].join("\n"),
    `${VERIFICATION.rule.label}: ${VERIFICATION.rule.meaning} ${VERIFICATION.ai.label}: ${VERIFICATION.ai.meaning}`,
    `## Contradictions: ${total}`,
    ...contradictions.map(({ claim, finding }, index) =>
      [
        `### Contradiction ${index + 1}`,
        `${VERIFICATION[verificationOf(claim)].label}. Severity: ${SEVERITY_LABEL[finding.severity]}.`,
        block(`${finding.title}\n${finding.explanation}`),
        `The docs say, in ${link(claim.path, claim.startLine, claim.endLine)}:`,
        block(claim.text),
        ...finding.evidence.flatMap((item) =>
          item.path && item.startLine && item.excerpt !== null
            ? [`The code says, in ${link(item.path, item.startLine, item.endLine ?? item.startLine)}:`, block(item.excerpt)]
            : [`Searched ${count(item.filesSearched ?? 0, "file")} and found no match for ${inline(item.searchedFor ?? "it")}.`],
        ),
      ].join("\n\n"),
    ),
    total > contradictions.length && `Only the first ${contradictions.length} are listed.`,
  ];
  return `${sections.filter(Boolean).join("\n\n")}\n`;
}

export const reportFileName = ({ repository, commitSha }: Report) =>
  `docuraccoon-${repository.fullName.replace(/[^\w.-]+/g, "-")}-${commitSha.slice(0, 7)}.md`;
