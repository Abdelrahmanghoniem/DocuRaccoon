import { baseNameOf, isCode, unlessTooDeep } from "../files";
import type { Location, Snapshot, SourceFile } from "../types";
import { readPackage } from "./packages";
import { exportedMethods, readSource } from "./source";
import type { Facts } from "./types";

const NEXT_APP_ROUTE = /(?:^|\/)app\/((?:.+\/)?)route\.[cm]?[jt]sx?$/;
const NEXT_PAGES_ROUTE = /(?:^|\/)pages\/(api\/.+)\.[cm]?[jt]sx?$/;

export function collectFacts(snapshot: Snapshot): Facts {
  const facts: Facts = { packages: [], unreadablePackages: [], unparsed: [], environmentReads: new Map(), routes: [] };
  for (const file of snapshot.files) {
    if (baseNameOf(file.path) === "package.json") {
      const found = unlessTooDeep(() => readPackage(file));
      if (found) facts.packages.push(found);
      else facts.unreadablePackages.push(file.path);
    } else if (isCode(file.path)) {
      const isRead = unlessTooDeep(() => {
        readSource(file, facts);
        readNextRoute(file, facts);
        return true;
      });
      if (!isRead) facts.unparsed.push(file.path);
    }
  }
  return facts;
}

function readNextRoute(file: SourceFile, facts: Facts): void {
  const wholeFile: Location = { path: file.path, startLine: 1, endLine: 1 };
  const rewrites = /(^|\/)next\.config\.[cm]?[jt]s$/.test(file.path) && /\b(rewrites|basePath)\b/.test(file.content);
  if (rewrites) facts.unresolvedRoutes ??= wholeFile;

  const pages = NEXT_PAGES_ROUTE.exec(file.path);
  if (pages) facts.routes.push({ method: "ANY", route: toRoute(pages[1]!), location: wholeFile, isFullPath: true });

  const app = NEXT_APP_ROUTE.exec(file.path);
  if (!app) return;
  const route = toRoute(app[1]!);
  const methods = exportedMethods(file);
  if (!methods) facts.routes.push({ method: "ANY", route, location: wholeFile, isFullPath: true });
  else for (const [method, location] of methods) facts.routes.push({ method, route, location, isFullPath: true });
}

/** Turns a Next.js folder path into a route: drops (groups) and @slots, maps [id] to :id and [...rest] to *. */
function toRoute(folders: string): string {
  const segments = folders
    .split("/")
    .filter((segment) => segment && segment !== "index" && !/^(\(.*\)|@.*)$/.test(segment))
    .map((segment) => (/^\[{1,2}\.\.\./.test(segment) ? "*" : segment.replace(/^\[(.+)\]$/, ":$1")));
  return `/${segments.join("/")}`;
}
