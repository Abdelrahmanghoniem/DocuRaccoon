import type { Claim, ClaimTarget, SourceFile, VersionSubject } from "../types";
import { directoryOf, resolvePath } from "../files";
import { scriptsRunBy } from "./commands";
import { parseDocument, type Document, type Fragment } from "./markdown";

type Located = { target: ClaimTarget; line: number };

// The docs themselves say the statement is not about the present.
export const NOT_CURRENT =
  /\b(removed|deprecated|no longer|renamed|instead of|previously|formerly|legacy|unused|planned|coming soon|todo|not yet|future|upgrad\w*|migrat\w+ from|used to)\b/i;
// The docs agree that the code does not use it, so there is nothing to contradict.
const SAID_TO_BE_UNUSED = /\b(?:not|isn't|aren't|never)\s+(?:yet\s+|currently\s+|actually\s+)?(?:referenced|read|used|implemented)\b/i;
// The reader is asked to make the file, or it is only an illustration.
const HYPOTHETICAL = /\b(creat\w*|generat\w*|add an?|new file|plac(?:e|ed)|put|saved?|outputs?|writes?|written|for example|e\.g\.|such as|your|like)\b/i;
const SHELL = new Set(["", "sh", "bash", "shell", "zsh", "console", "terminal", "powershell", "ps1", "cmd"]);
const ENV_FILE = new Set(["env", "dotenv", "ini", "properties"]);

function scripts(document: Document): Located[] {
  // Docs that show a script to add are talking about the reader's project.
  const shown = document.codeBlocks.filter((block) => /"scripts"\s*:/.test(block)).join("\n");
  return document.fragments.flatMap((fragment) => {
    const isShell = fragment.type === "codeLine" && SHELL.has(fragment.language ?? "");
    if (!isShell && fragment.type !== "inlineCode") return [];
    return scriptsRunBy(fragment.value)
      .filter(({ script }) => !shown.includes(`"${script}"`))
      .map((run) => ({ target: { kind: "SCRIPT", ...run }, line: fragment.line }));
  });
}

const VARIABLE = "[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+";
const INLINE_VARIABLE = new RegExp(`^(?:export\\s+|\\$)?(${VARIABLE})(=.*)?$`);
const ASSIGNMENT = new RegExp(`^\\s*(?:export\\s+)?(${VARIABLE})=`);
const READ_IN_CODE = new RegExp(`\\b${VARIABLE}\\b(?!\\s*=)`, "g");
const ABOUT_ENVIRONMENT = /\benv(ironment)?\b|\.env\b/i;

function environmentVariables(document: Document): Located[] {
  // Docs that show the code which reads a variable teach the reader to add both.
  const taught = new Set(document.codeBlocks.flatMap((block) => block.match(READ_IN_CODE) ?? []));
  return document.fragments.flatMap((fragment) => {
    let name: string | undefined;
    if (fragment.type === "inlineCode") {
      const match = INLINE_VARIABLE.exec(fragment.value.trim());
      if (match && (match[2] || ABOUT_ENVIRONMENT.test(`${fragment.heading} ${fragment.context}`))) name = match[1];
    } else if (fragment.type === "codeLine" && (SHELL.has(fragment.language ?? "") || ENV_FILE.has(fragment.language ?? ""))) {
      name = ASSIGNMENT.exec(fragment.value)?.[1];
    }
    return name && !taught.has(name) ? [{ target: { kind: "ENV_VAR", name }, line: fragment.line }] : [];
  });
}

const PATH_MENTION = /^(?:\.\/)?[\w@.()[\]-]+(?:\/[\w@.()[\]-]+)+\.[A-Za-z][A-Za-z0-9]{0,4}$/;
const PLACEHOLDER = /(^|\/)(path|your|my|foo|bar|example|some)[^/]*\//i;
/** src/PROVIDER_NAME.js stands for any provider. Documents such as CODE_OF_CONDUCT.md really have such names. */
const PLACEHOLDER_FILE = /(^|\/)[A-Z]+(_[A-Z]+)+\.(?!mdx?$)\w+$/;
/** [SECURITY_URL] is a blank to fill in. Folders of parameters such as [id] are not written in capitals. */
const BLANK = /\[[A-Z][A-Z\d_ -]*\]/;
/** src/.../page.tsx leaves out what is between. */
const SHORTENED = /(^|\/)\.{3,}(\/|$)/;
/** Below such a heading, paths belong to what the reader is about to make. */
const MAKING_SOMETHING = /\b(creat\w*|add(?:ing)?|new)\b/i;

function filePaths(document: Document): Located[] {
  const directory = directoryOf(document.path);
  const claim = (written: string, relatives: (string | undefined)[], line: number): Located[] => {
    const candidates = [...new Set(relatives.filter((path) => path !== undefined))];
    return candidates.length > 0 ? [{ target: { kind: "FILE_PATH", written, candidates }, line }] : [];
  };
  return document.fragments.flatMap((fragment) => {
    if (fragment.type === "link") {
      const target = fragment.value.replace(/[?#].*$/, "");
      // Site routers rewrite MDX and root-relative links, so only plain relative Markdown links name files.
      if (!target || /^([a-z][a-z\d+.-]*:|\(?\/)/i.test(target) || document.path.endsWith(".mdx") || BLANK.test(target)) return [];
      let decoded = target;
      try {
        decoded = decodeURIComponent(target);
      } catch {
        // A stray % is part of the name.
      }
      return claim(target, [resolvePath(directory, decoded)], fragment.line);
    }
    if (fragment.type !== "inlineCode" || fragment.isLinkText) return [];
    const written = fragment.value.trim().replace(/:\d+(-\d+)?$/, "");
    if (!PATH_MENTION.test(written) || PLACEHOLDER.test(written) || PLACEHOLDER_FILE.test(written) || SHORTENED.test(written) || /[^./]\/\.\.\//.test(written)) return [];
    // "A `presets.ts`" could exist. "The `presets.ts`" does.
    if (/\ban? $/i.test(fragment.context.slice(0, Math.max(0, fragment.context.indexOf(fragment.value))))) return [];
    if (HYPOTHETICAL.test(fragment.context) || MAKING_SOMETHING.test(fragment.heading)) return [];
    // Unlike a link, "../../docs/a.md" in running text can start at any folder above the document, such as the package's own.
    const parts = directory.split("/");
    const above = /^\.\.?\//.test(written) ? parts.map((_, i) => resolvePath(parts.slice(0, i).join("/"), written)) : [];
    return claim(written, [resolvePath("", written), resolvePath(directory, written), ...above], fragment.line);
  });
}

const ENDPOINT = /\b(GET|POST|PUT|PATCH|DELETE)\s+(\/[^\s`'"|),;]*)/g;

function apiRoutes(document: Document): Located[] {
  return document.fragments
    .filter((fragment) => fragment.type === "prose" || (fragment.type === "codeLine" && ["", "http"].includes(fragment.language ?? "")))
    .flatMap((fragment) =>
      [...fragment.value.matchAll(ENDPOINT)].map((match): Located => {
        const route = match[2]!.replace(/\?.*$/, "").replace(/[.:]+$/, "");
        return { target: { kind: "API_ROUTE", method: match[1]!, route }, line: lineContaining(document, fragment, match[2]!) };
      }),
    )
    .filter(({ target }) => target.kind === "API_ROUTE" && target.route.length > 1);
}

const NODE: VersionSubject = { label: "Node.js", package: "node" };
const NODE_VERSION = /\bNode(?:\.js)?\s{0,3}(?:version\s{0,3})?(?:>=|≥|\^|~)?\s{0,3}v?(\d+(?:\.\d+){0,2})/gi;
const REQUIREMENT = /requir|prerequisite|\bneeds?\b|install|\bor (?:newer|later|higher|above)|\d\+|>=|≥|minimum/i;
const PACKAGE_VERSIONS: [VersionSubject, RegExp][] = [
  [{ label: "Next.js", package: "next" }, /\bNext\.js\s+v?(\d+)\b/g],
  [{ label: "React", package: "react" }, /\bReact\s+v?(\d+)\b/g],
  [{ label: "Vue", package: "vue" }, /\bVue(?:\.js)?\s+v?(\d+)\b/g],
  [{ label: "Express", package: "express" }, /\bExpress\s+v?(\d+)\b/g],
  [{ label: "Prisma", package: "prisma" }, /\bPrisma\s+v?(\d+)\b/g],
  [{ label: "Tailwind CSS", package: "tailwindcss" }, /\bTailwind(?: ?CSS)?\s+v?(\d+)\b/g],
  [{ label: "TypeScript", package: "typescript" }, /\bTypeScript\s+v?(\d+)\b/g],
];
const THIS_PROJECT = /\b(project|app|application|repo|repository|package|library|cli|site|server|service|it|you|we|development|setup)\b/i;
// Naming a version is not enough: "Next.js 13 introduced the App Router" says nothing about this project.
const IN_USE_BEFORE = /\b(built (with|on|using)|uses|powered by|runs on|written in|based on|made with)\b/i;
const IN_USE_HEADING = /\b(stack|tech\w*|built with|requirements?|prerequisites?|dependencies)\b/i;
// Describes a range of supported versions or a comparison, not the version in use.
const NOT_IN_USE = /\b(support\w*|compatib\w*|peer|since|from|before|until|or (?:newer|later|higher|above)|when|if)\b|\d\+|>=|≥|</i;

/** "The Acme community node 1.0.2" is a part of some product. Node.js is not called "the node". */
const isSomeNode = (before: string, written: string) => written.startsWith("node") && !/^node\.js/i.test(written) && /\b(the|an?)\s+([\w'-]+\s+){0,3}$/i.test(before);

/** The sentence that holds the text at `index`. */
function sentenceAt(text: string, index: number): string {
  const start = Math.max(...[". ", "! ", "? "].map((end) => text.lastIndexOf(end, index - 1) + 1));
  const length = text.slice(index).search(/[.!?]\s/);
  return text.slice(start, length === -1 ? undefined : index + length);
}

/** "Prisma 7 needs Node 20" is about Prisma, not about this project. */
function isAboutAnotherProduct(before: string): boolean {
  const sentence = before.split(/[.!?]\s/).at(-1)!;
  const verb = sentence.search(/\b(needs?|requires?)\b/i);
  const subject = sentence.slice(0, Math.max(0, verb)).trim();
  return subject !== "" && !THIS_PROJECT.test(subject);
}

function versions(document: Document): Located[] {
  return document.fragments
    .filter((fragment) => fragment.type === "prose")
    .flatMap((fragment) => {
      const claims: Located[] = [];
      const add = (subject: VersionSubject, match: RegExpExecArray) =>
        claims.push({
          target: { kind: "VERSION", subject, version: match[1]! },
          line: lineContaining(document, fragment, match[0]),
        });
      for (const match of fragment.value.matchAll(NODE_VERSION)) {
        const before = fragment.value.slice(0, match.index);
        if (!REQUIREMENT.test(`${fragment.heading} ${sentenceAt(fragment.value, match.index)}`)) continue;
        if (!isAboutAnotherProduct(before) && !isSomeNode(before, match[0])) add(NODE, match);
      }
      if (!NOT_IN_USE.test(fragment.value)) {
        for (const [subject, pattern] of PACKAGE_VERSIONS) {
          for (const match of fragment.value.matchAll(pattern)) {
            const isInUse = IN_USE_HEADING.test(fragment.heading) || IN_USE_BEFORE.test(fragment.value.slice(0, match.index));
            if (isInUse) add(subject, match);
          }
        }
      }
      return claims;
    });
}

/** Prose can span several lines. Finds the one that holds `text`, falling back to the first line of the block. */
function lineContaining(document: Document, fragment: Fragment, text: string): number {
  if (fragment.type !== "prose") return fragment.line;
  for (let line = fragment.line; line <= document.lines.length; line++) {
    const source = document.lines[line - 1]!;
    if (line > fragment.line && source.trim() === "") break;
    if (source.includes(text)) return line;
  }
  return fragment.line;
}

function identity(target: ClaimTarget): string {
  switch (target.kind) {
    case "SCRIPT":
      return `script ${target.script} ${target.mayBeBinary}`;
    case "ENV_VAR":
      return `env ${target.name}`;
    case "FILE_PATH":
      return `file ${target.candidates.join()}`;
    case "API_ROUTE":
      return `route ${target.method} ${target.route}`;
    case "VERSION":
      return `version ${target.subject.package} ${target.version}`;
  }
}

/** Reads one document. A repeated statement is reported once, where it first appears. */
export function extractClaims(file: SourceFile): Claim[] {
  const document = parseDocument(file);
  const current = document.fragments.filter(
    ({ context, heading }) => !NOT_CURRENT.test(`${context} ${heading}`) && !SAID_TO_BE_UNUSED.test(context),
  );
  const view = { ...document, fragments: current };
  const unused = document.fragments.filter(({ type, context }) => type === "inlineCode" && SAID_TO_BE_UNUSED.test(context)).map(({ value }) => value);
  const claims = new Map<string, Claim>();
  for (const { target, line } of [scripts, environmentVariables, filePaths, apiRoutes, versions].flatMap((read) => read(view))) {
    // Said once is enough for the whole document.
    if (target.kind === "ENV_VAR" && unused.includes(target.name)) continue;
    const id = identity(target);
    if (claims.has(id)) continue;
    const text = document.lines[line - 1]?.trim() ?? "";
    claims.set(id, { ...target, path: file.path, startLine: line, endLine: line, text });
  }
  return [...claims.values()].sort((a, b) => a.startLine - b.startLine);
}
