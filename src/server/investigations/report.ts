import "server-only";
import { count } from "@/count";
import type { Report } from "./case-file";
import { proseCoverage } from "./prose-coverage";
import { lineLabel, sourceUrl } from "./source-url";

const SEVERITY = { HIGH: "High", MEDIUM: "Medium", LOW: "Low" };
const VERDICT = { VERIFIED: "Verified by rule", LIKELY: "Likely, AI judgment", INCONCLUSIVE: "Inconclusive" };

/** One more backtick than any run inside, so the text cannot end its own block. */
const ticksFor = (text: string, least: number) =>
  "`".repeat(Math.max(least, ...(text.match(/`+/g) ?? []).map((run) => run.length + 1)));

/** Text from a repository or the AI only appears as code, so it cannot add links, images, mentions or HTML. */
const block = (text: string) => {
  const fence = ticksFor(text, 3);
  return `${fence}text\n${text}\n${fence}`;
};
const inline = (text: string) => {
  const ticks = ticksFor(text, 1);
  return `${ticks} ${text.replace(/\s+/g, " ")} ${ticks}`;
};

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
      "| Checked by | Contradicted | Inconclusive | Consistent | Not reviewed | Dismissed |",
      "|---|---|---|---|---|---|",
      countLine("Rules", counts),
      countLine(aiModel ? `AI (${inline(aiModel)})` : "AI", aiCounts),
    ].join("\n"),
    "Rules prove a contradiction. The AI only gives a judgment, with quotes that were found in the code.",
    `## Contradictions: ${total}`,
    ...contradictions.map(({ claim, finding }, index) =>
      [
        `### Contradiction ${index + 1}`,
        `${VERDICT[finding.verdict]}. Severity: ${SEVERITY[finding.severity]}.`,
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
