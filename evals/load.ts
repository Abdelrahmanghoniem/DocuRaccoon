import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { Snapshot } from "../src/engine/types";

const IGNORED_DIRECTORIES = new Set([".git", "node_modules", ".next", "dist", "build", "coverage"]);
const MAX_FILE_BYTES = 1_000_000;

/** Reads a local folder for evals and manual runs. Production snapshots come from GitHub. */
export function loadSnapshot(root: string): Snapshot {
  const snapshot: Snapshot = { files: [], paths: [], skipped: [] };
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRECTORIES.has(entry.name)) walk(absolute);
      } else if (entry.isFile()) {
        const path = relative(root, absolute).split(sep).join("/");
        snapshot.paths.push(path);
        if (statSync(absolute).size > MAX_FILE_BYTES) snapshot.skipped.push({ path, reason: "too large" });
        else {
          const content = readFileSync(absolute, "utf8");
          if (!content.includes("\0")) snapshot.files.push({ path, content });
        }
      }
    }
  };
  walk(root);
  return snapshot;
}
