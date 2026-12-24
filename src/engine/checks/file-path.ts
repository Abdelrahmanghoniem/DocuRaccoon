import ignore from "ignore";
import { baseNameOf } from "../files";
import type { Facts } from "../facts/types";
import type { CheckResult, ClaimOf, Snapshot } from "../types";
import { CONSISTENT, contradicted, inconclusive } from "./result";

const withoutScriptExtension = (path: string) => path.replace(/\.[cm]?[jt]sx?$/, "");

/** Whether the first folder of the path as written exists where the path would start. */
function startsInRepository(candidate: string, written: string, snapshot: Snapshot): boolean {
  const relative = written.replace(/^\.\//, "");
  const base = candidate.endsWith(relative) ? candidate.slice(0, -relative.length) : "";
  const first = candidate.slice(base.length).split("/")[0];
  return snapshot.paths.some((path) => path.startsWith(`${base}${first}/`));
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
  const rules = snapshot.files.find((file) => file.path === ".gitignore");
  if (rules && candidates.some((candidate) => ignore().add(rules.content).ignores(candidate))) {
    return inconclusive(title, "Git ignores this path, so it may be created locally or at build time.");
  }
  // "next/font.js" is an import, not a file of this repository.
  const isLink = claim.text.includes(`](${written}`);
  if (!isLink && !candidates.some((candidate) => startsInRepository(candidate, written, snapshot))) {
    return inconclusive(title, "This may be a path in a package or in the reader's own project.");
  }
  const moved = snapshot.paths.filter((path) => baseNameOf(path) === baseNameOf(candidates[0]!));
  return contradicted(
    "LOW",
    title,
    `No file or folder has this path.${moved.length === 1 ? ` A file with the same name is at ${moved[0]}.` : ""}`,
    [{ kind: "ABSENCE", searchedFor: candidates.join(" or "), filesSearched: snapshot.paths.length, filesSkipped: 0 }],
  );
}
