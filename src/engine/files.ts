import type { Evidence, Location, Snapshot, SourceFile } from "./types";

export const linesOf = (content: string) => content.split(/\r?\n/);

/** Cuts the excerpt from the file itself, so cited evidence always exists at the cited lines. */
export function excerpt(snapshot: Snapshot, { path, startLine, endLine }: Location): Evidence {
  const file = snapshot.files.find((candidate) => candidate.path === path);
  if (!file) throw new Error(`Cannot cite ${path}: it is not in the snapshot`);
  return {
    kind: "EXCERPT",
    path,
    startLine,
    endLine,
    excerpt: linesOf(file.content).slice(startLine - 1, endLine).join("\n"),
  };
}

export const directoryOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf("/")));
export const baseNameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** Joins and normalizes. Returns undefined when the result would leave the repository. */
export function resolvePath(directory: string, relative: string): string | undefined {
  const result: string[] = [];
  for (const part of `${directory}/${relative}`.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (result.pop() === undefined) return undefined;
    } else result.push(part);
  }
  return result.join("/");
}

// Sample code is neither the project's documentation nor its behaviour.
const SAMPLE = /(^|\/)(node_modules|vendor|fixtures?|__fixtures__|__tests__|tests?|examples?|templates?|evals?)\//i;
// Records of the past or of plans. They are allowed to disagree with today's code.
const HISTORICAL =
  /(^|\/)(change-?log|history|releases?|release-notes|migrat(ion|ing)[^/]*|upgrad(e|ing)[^/]*)\.mdx?$|(^|\/)(adrs?|rfcs?|plans?|specs?|proposals?|archive[ds]?|blog|changelogs?|\.changeset)\//i;
const CODE = /\.([cm]?[jt]sx?|vue|svelte|astro)$/;

// Tool folders such as .agents hold third-party instructions. .github holds the project's own docs.
const TOOLING = /(^|\/)\.(?!github\/)[^/]+\//;

export const isDocumentation = ({ path }: SourceFile) =>
  /\.mdx?$/i.test(path) && !TOOLING.test(path) && !SAMPLE.test(path) && !HISTORICAL.test(path);
// Below these folders, "templates" or "examples" is a feature of the product, such as the route /api/templates.
const SOURCE_ROOT = /(^|\/)(src|app|pages|routes|server)\/.*$/;
export const isCode = (path: string) => CODE.test(path) && !SAMPLE.test(path.replace(SOURCE_ROOT, "$1"));

/** Runs a parser. Undefined when the input is nested too deeply, so one hostile file cannot end the investigation. */
export function unlessTooDeep<T>(parse: () => T): T | undefined {
  try {
    return parse();
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}
/** Files that can put a variable to use: code, tests, containers, CI and schemas. Docs and env samples only describe it. */
export const isConsumer = (path: string) =>
  !/\.(mdx?|txt|rst|lock)$|(^|\/)(\.env[^/]*|[^/]*\.env|package-lock\.json|pnpm-lock\.yaml)$/i.test(path);
