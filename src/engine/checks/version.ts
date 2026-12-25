import semver from "semver";
import { directoryOf, excerpt } from "../files";
import type { DeclaredVersion, Facts } from "../facts/types";
import type { CheckResult, ClaimOf, Snapshot } from "../types";
import { CONSISTENT, contradicted, inconclusive } from "./result";

export function checkVersion(claim: ClaimOf<"VERSION">, facts: Facts, snapshot: Snapshot): CheckResult {
  const { subject, version } = claim;
  const isNode = subject.package === "node";
  // Prefer the package the document sits in, then the root.
  const directory = directoryOf(claim.path);
  const nearest = [...facts.packages]
    .filter((item) => item.directory === "" || directory === item.directory || directory.startsWith(`${item.directory}/`))
    .sort((a, b) => b.directory.length - a.directory.length);
  const declared: DeclaredVersion[] = isNode
    ? nearest.flatMap((item) => item.node ?? []).slice(0, 1)
    : facts.packages.flatMap((item) => item.dependencies.get(subject.package) ?? []);

  const title = `${subject.label} ${version} does not match the declared version`;
  const usable = declared.filter(({ range }) => semver.validRange(range) && range !== "*" && range !== "");
  if (usable.length === 0 || usable.length < declared.length) {
    return inconclusive(title, `package.json does not declare a comparable ${subject.label} version.`);
  }
  // "18" covers every 18.x release, so it only conflicts when no such release is allowed.
  if (usable.some(({ range }) => semver.intersects(version, range, { includePrerelease: true }))) return CONSISTENT;
  // Asking readers for a newer runtime than the minimum is stricter, not wrong.
  if (isNode && usable.every(({ range }) => semver.gt(semver.coerce(version)!, semver.minVersion(range)!))) return CONSISTENT;

  // In a repository of several packages, the document can be about any of them.
  const isDeclared = ({ range }: DeclaredVersion) => semver.validRange(range) && semver.eq(semver.minVersion(range)!, semver.coerce(version)!);
  if (isNode && facts.packages.some(({ node }) => node && isDeclared(node))) return CONSISTENT;

  // A tool deep inside a package can have a requirement of its own.
  const isAboutPackage = facts.packages.some((item) => item.directory === directory) || !directory.includes("/");
  if (isNode && !isAboutPackage) return inconclusive(title, "This may be the requirement of one tool, not of the project.");

  const ranges = [...new Set(usable.map(({ range }) => range))].join(", ");
  return contradicted(
    "MEDIUM",
    title,
    `The documentation says ${version}, but package.json ${isNode ? "requires" : "uses"} ${ranges}.`,
    usable.map(({ location }) => excerpt(snapshot, location)),
  );
}
