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

/** Notes on work that was done or measured. They name files as they were at the time. */
const WORK_LOG =
  /(^|\/)([^/]*[-_ ])?(baselines?|benchmarks?|findings|(work|dev)-?log|journal|post-?mortem|retro(spective)?|roadmap|milestones?|migration|todos?|audit|investigation|research|evidence|status|progress)([-_ ][^/]*)?\.mdx?$|[-_ ](plan|proposal|review)\.mdx?$/i;
/** A folder named after one version, such as docs/3.0, describes that version. */
const OF_ONE_VERSION = /(^|\/)docs?\/v?\d+\.\d+[^/]*\//i;
/** Experiments and lists of other people's work name files of other projects. */
const ABOUT_OTHERS = /(^|\/)experiments?\/|(^|\/)(third[-_ ]?party[^/]*|notices?|credits|acknowledge?ments?|attributions?|sources)\.mdx?$/i;
/** Instructions for an AI tool on how to make something. Their files and commands are examples or do not exist yet. */
const SKILL = /(^|\/)skills\/|(^|\/)SKILL\.mdx?$/;
// Tool folders such as .agents hold third-party instructions. .github holds the project's own docs.
const TOOLING = /(^|\/)\.(?!github\/)[^/]+\//;

// Forms to fill in. Their links and paths are examples.
const FORM = /(^|\/)(pull_request_template|issue_template)(\.mdx?$|\/)/i;

export const isDocumentation = ({ path }: SourceFile) =>
  /\.mdx?$/i.test(path) && !TOOLING.test(path) && !FORM.test(path) && !SAMPLE.test(path) && !HISTORICAL.test(path) && !WORK_LOG.test(path) && !SKILL.test(path) && !OF_ONE_VERSION.test(path) && !ABOUT_OTHERS.test(path);

const DATED_HEADING = /^#{1,6}\s.*\b(20\d\d-\d\d-\d\d|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2},? 20\d\d)\b/i;
/** A document with several dated headings is a journal, whatever its name is. */
export const isJournal = ({ content }: SourceFile) => linesOf(content).filter((line) => DATED_HEADING.test(line)).length >= 3;

const SITE_CONFIG = /^(docusaurus\.config\.\w+|astro\.config\.\w+|source\.config\.\w+|mkdocs\.ya?ml|mint\.json|docs\.json|\.vitepress)$/;
const ABOUT_THE_REPOSITORY = /(^|\/)(readme|contributing|development|architecture|agents|claude)[^/]*\.md$/i;
/** Whether a tool turns this document into a page of a website. Such pages are written for the users of the product. */
export const isWebsitePage = (document: string, { paths }: Snapshot) =>
  /\.mdx$/i.test(document) ||
  (!ABOUT_THE_REPOSITORY.test(document) &&
    paths.some((path) =>
      path.split("/").some((part, i, parts) => SITE_CONFIG.test(part) && `${directoryOf(document)}/`.startsWith(i === 0 ? "" : `${parts.slice(0, i).join("/")}/`)),
    ));
// Below these folders, "templates" or "examples" is a feature of the product, such as the route /api/templates.
const SOURCE_ROOT = /(^|\/)(src|app|pages|routes|server)\/.*$/;
export const isCode = (path: string) => CODE.test(path) && !SAMPLE.test(path.replace(SOURCE_ROOT, "$1"));

export const MAX_FILE_BYTES = 1_000_000;

const NOT_TEXT =
  /\.(png|jpe?g|gif|webp|avif|bmp|ico|icns|svg|psd|ai|sketch|fig|pdf|docx?|xlsx?|pptx?|zip|gz|tgz|bz2|xz|7z|rar|jar|war|mp[34]|m4[av]|mov|avi|webm|wav|ogg|flac|woff2?|ttf|otf|eot|exe|dll|so|dylib|bin|wasm|class|pyc|db|sqlite3?|csv|tsv|parquet|map|snap)$/i;
const SENSITIVE =
  /(^|\/)(\.env(?!\.(example|sample|template|defaults)$)(\.[^/]*)?|\.netrc|id_(rsa|dsa|ecdsa|ed25519)[^/]*|[^/]*\.(pem|key|p12|pfx|jks|keystore|ppk))$/i;

/**
 * Whether a loader should read this file. The others are listed by path only: they cannot settle a claim, so they do
 * not count as skipped, and secrets are never loaded.
 */
export const isWorthReading = (path: string) => !NOT_TEXT.test(path) && !SENSITIVE.test(path);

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
