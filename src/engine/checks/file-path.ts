import ignore from "ignore";
import { baseNameOf, directoryOf, isWebsitePage, linesOf } from "../files";
import type { Facts } from "../facts/types";
import type { CheckResult, ClaimOf, Snapshot } from "../types";
import { CONSISTENT, contradicted, inconclusive } from "./result";

const withoutScriptExtension = (path: string) => path.replace(/\.[cm]?[jt]sx?$/, "");

/** Whether the first folder of the path as written exists where the path would start. */
function startsInRepository(candidate: string, written: string, snapshot: Snapshot): boolean {
  const relative = written.replace(/^(\.{1,2}\/)+/, "");
  const base = candidate.endsWith(relative) ? candidate.slice(0, -relative.length) : "";
  const first = candidate.slice(base.length).split("/")[0];
  return snapshot.paths.some((path) => path.startsWith(`${base}${first}/`));
}

/** Every folder can have a .gitignore, which applies to what is below it. */
const isIgnored = (path: string, { files }: Snapshot) =>
  files.some((file) => {
    if (baseNameOf(file.path) !== ".gitignore") return false;
    const directory = directoryOf(file.path);
    const below = directory === "" ? path : path.startsWith(`${directory}/`) ? path.slice(directory.length + 1) : "";
    return below !== "" && ignore().add(file.content).ignores(below);
  });

const REPOSITORY_LINK = /github\.com\/([\w.-]+\/[\w.-]+)/gi;
/** "`a/b.md` in `owner/name`", "the infra repo's `a/b.md`", or a link to another repository in the same line. */
function namesAnotherRepository({ path, startLine, text, written }: ClaimOf<"FILE_PATH">, { files }: Snapshot): boolean {
  if (/\brepo(sitory)?['’]s\b/i.test(text)) return true;
  const own = files.find((file) => file.path === "package.json")?.content.toLowerCase() ?? "";
  const file = files.find((candidate) => candidate.path === path);
  const lines = file ? linesOf(file.content).slice(Math.max(0, startLine - 2), startLine) : [text];
  const linked = [...lines.join("\n").matchAll(REPOSITORY_LINK)].map(([, name]) => name!.toLowerCase().replace(/\.git$/, ""));
  if (linked.some((name) => !own.includes(name))) return true;
  return text.slice(text.indexOf(written) + written.length).search(/^`? (in|of|from) `[\w.-]+\/[\w.-]+`/) === 0;
}

export function checkFilePath(claim: ClaimOf<"FILE_PATH">, _facts: Facts, snapshot: Snapshot): CheckResult {
  const { candidates, written } = claim;
  const exists = snapshot.paths.some((path) =>
    candidates.some(
      (candidate) =>
        candidate === "" ||
        path === candidate ||
        path.startsWith(`${candidate}/`) ||
        path.endsWith(`/${candidate}`) ||
        // Documentation sites link pages without the extension.
        path === `${candidate}.md` ||
        path === `${candidate}.mdx` ||
        // TypeScript imports name the compiled file: ./flags.js is flags.ts.
        (/\.[cm]?jsx?$/.test(candidate) && withoutScriptExtension(path) === withoutScriptExtension(candidate)),
    ),
  );
  if (exists) return CONSISTENT;

  const title = `${written} does not exist`;
  const unread = [...snapshot.links, ...snapshot.submodules];
  if (candidates.some((candidate) => unread.some((link) => candidate === link || candidate.startsWith(`${link}/`)))) {
    return inconclusive(title, "This path is behind a symbolic link or a submodule, which is not followed.");
  }
  if (candidates.some((candidate) => isIgnored(candidate, snapshot))) {
    return inconclusive(title, "Git ignores this path, so it may be created locally or at build time.");
  }
  // "next/font.js" is an import, not a file of this repository.
  const isLink = claim.text.includes(`](${written}`);
  if (!isLink && !candidates.some((candidate) => startsInRepository(candidate, written, snapshot))) {
    return inconclusive(title, "This may be a path in a package or in the reader's own project.");
  }
  if (!isLink && namesAnotherRepository(claim, snapshot)) {
    return inconclusive(title, "The same line names another repository, so the file may be there.");
  }
  if (isLink && !/\.\w+$/.test(written) && isWebsitePage(claim.path, snapshot)) {
    return inconclusive(title, "This may be the address of a page on the docs website, not of a file.");
  }
  const moved = snapshot.paths.filter((path) => baseNameOf(path) === baseNameOf(candidates[0]!));
  return contradicted(
    "LOW",
    title,
    `No file or folder has this path.${moved.length === 1 ? ` A file with the same name is at ${moved[0]}.` : ""}`,
    [{ kind: "ABSENCE", searchedFor: candidates.join(" or "), filesSearched: snapshot.paths.length, filesSkipped: 0 }],
  );
}
