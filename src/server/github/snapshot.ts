import "server-only";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { isWorthReading, MAX_FILE_BYTES } from "@/engine/files";
import type { Snapshot } from "@/engine/types";
import { errors } from "../errors";
import { downloadArchive, readTree, type GitHubRepository, type TreeEntry } from "./api";
import { readArchive } from "./archive";

const MAX_REPOSITORY_BYTES = 400_000_000;
const MAX_TEXT_BYTES = 40_000_000;
const SYMLINK = "120000";

/** The repository at one commit. The tree says which files exist, because archives leave some out. */
export async function readSnapshot(token: string, { fullName }: GitHubRepository, sha: string): Promise<Snapshot> {
  const tree = await readTree(token, fullName, sha);
  const plan = planSnapshot(tree);
  if (plan.wanted.size === 0) return plan.snapshot;
  const archive = await downloadArchive(token, fullName, sha);
  const contents = await readArchive(Readable.fromWeb(archive as ReadableStream), plan.wanted);
  return fill(plan, contents);
}

interface SnapshotPlan {
  snapshot: Snapshot;
  wanted: Set<string>;
}

/** Decides what to read before downloading anything. */
export function planSnapshot(tree: TreeEntry[]): SnapshotPlan {
  const snapshot: Snapshot = { files: [], paths: [], links: [], submodules: [], skipped: [] };
  const wanted = new Set<string>();
  let repositoryBytes = 0;
  let textBytes = 0;
  for (const { path, mode, type, size = 0 } of tree) {
    if (type === "tree") continue;
    if (type === "commit" || mode === SYMLINK) {
      (type === "commit" ? snapshot.submodules : snapshot.links).push(path);
      continue;
    }
    snapshot.paths.push(path);
    repositoryBytes += size;
    if (!isWorthReading(path)) continue;
    if (/(^|\/)node_modules\//.test(path)) snapshot.skipped.push({ path, reason: "installed dependency" });
    else if (size > MAX_FILE_BYTES) snapshot.skipped.push({ path, reason: "too large" });
    else {
      wanted.add(path);
      textBytes += size;
    }
  }
  if (repositoryBytes > MAX_REPOSITORY_BYTES || textBytes > MAX_TEXT_BYTES) throw errors.repositoryTooLarge();
  return { snapshot, wanted };
}

function fill({ snapshot, wanted }: SnapshotPlan, contents: Map<string, string>): Snapshot {
  for (const path of wanted) {
    const content = contents.get(path);
    if (content === undefined) snapshot.skipped.push({ path, reason: "not in the archive" });
    // Binary despite its name. It cannot settle a claim, so it is listed by path only.
    else if (!content.includes("\0")) snapshot.files.push({ path, content });
  }
  return snapshot;
}
