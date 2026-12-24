import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { isWorthReading, MAX_FILE_BYTES } from "../src/engine/files";
import type { Snapshot } from "../src/engine/types";

const IGNORED_DIRECTORIES = new Set([".git", "node_modules", ".next", "dist", "build", "coverage"]);

/** Reads a local folder for evals and manual runs. Production snapshots come from GitHub. */
export function loadSnapshot(root: string): Snapshot {
  const snapshot: Snapshot = { files: [], paths: [], links: [], submodules: [], skipped: [] };
  const walk = (directory: string) => {
    // Each system lists files in its own order, and results are numbered in reading order.
    const entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const entry of entries) {
      const absolute = join(directory, entry.name);
      const path = relative(root, absolute).split(sep).join("/");
      if (entry.isDirectory()) {
        if (!IGNORED_DIRECTORIES.has(entry.name)) walk(absolute);
      } else if (entry.isSymbolicLink()) snapshot.links.push(path);
      else if (entry.isFile()) {
        snapshot.paths.push(path);
        if (!isWorthReading(path)) continue;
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
