import type { Location } from "../types";

export interface DeclaredVersion {
  range: string;
  location: Location;
}

export interface PackageFacts {
  path: string;
  directory: string;
  scripts: Map<string, Location>;
  /** A package can be declared several times, for example as a peer and a dev dependency. */
  dependencies: Map<string, DeclaredVersion[]>;
  node?: DeclaredVersion;
}

export interface RouteFact {
  /** "ANY" when the handler accepts every method. */
  method: string;
  /** Express-style: parameters as ":name", catch-all as "*". */
  route: string;
  location: Location;
  /** False when a router may be mounted under a prefix we cannot see. */
  isFullPath: boolean;
}

/** What the code does, as far as syntax alone can tell. */
export interface Facts {
  packages: PackageFacts[];
  /** package.json files that could not be read. */
  unreadablePackages: string[];
  /** Code files the parser could not handle. */
  unparsed: string[];
  environmentReads: Map<string, Location>;
  /** A read whose variable name is computed at run time. */
  computedEnvironmentRead?: Location;
  routes: RouteFact[];
  /** Code that defines routes in a way syntax alone cannot resolve. */
  unresolvedRoutes?: Location;
}
