export interface SourceFile {
  /** Relative to the repository root, with forward slashes. */
  path: string;
  content: string;
}

export interface Snapshot {
  files: SourceFile[];
  /** Every path in the repository, including files whose content was not read. */
  paths: string[];
  /** Symbolic links, which are not followed. A target inside the repository is read at its own path. */
  links: string[];
  /** Folders whose content lives in another repository and was not read. Nothing can be proven absent when there are any. */
  submodules: string[];
  /** Files whose content could not be used. They limit what an absence can prove. */
  skipped: { path: string; reason: string }[];
}

export interface Location {
  path: string;
  startLine: number;
  endLine: number;
}

export type ClaimTarget =
  | { kind: "SCRIPT"; script: string; mayBeBinary: boolean }
  | { kind: "ENV_VAR"; name: string }
  | { kind: "FILE_PATH"; written: string; candidates: string[] }
  | { kind: "API_ROUTE"; method: string; route: string }
  | { kind: "VERSION"; subject: VersionSubject; version: string };

/** `label` is how people write it; `package` is the npm name, or "node" for the runtime. */
export interface VersionSubject {
  label: string;
  package: string;
}

export type ClaimKind = ClaimTarget["kind"];

/** Something the documentation says that code can confirm or refute. */
export type Claim = Location & ClaimTarget & { text: string };
export type ClaimOf<K extends ClaimKind> = Extract<Claim, { kind: K }>;

/** A statement in prose about what the code does. No rule can settle it. */
export interface Statement extends Location {
  kind: "BEHAVIOR";
  text: string;
  heading: string;
}

export type Evidence =
  | (Location & { kind: "EXCERPT"; excerpt: string })
  | { kind: "ABSENCE"; searchedFor: string; filesSearched: number; filesSkipped: number };

export type Severity = "LOW" | "MEDIUM" | "HIGH";

export interface Finding {
  /** Rules prove (VERIFIED) or abstain. LIKELY is an AI judgment with checked citations, and never more than that. */
  verdict: "VERIFIED" | "LIKELY" | "INCONCLUSIVE";
  severity: Severity;
  title: string;
  explanation: string;
  evidence: Evidence[];
}

export type CheckResult =
  | { outcome: "CONSISTENT"; finding?: undefined }
  | { outcome: "CONTRADICTED" | "INCONCLUSIVE"; finding: Finding };

/** NOT_REVIEWED: nobody has judged it. It must never be shown as consistent. */
export type ReviewResult = CheckResult | { outcome: "NOT_REVIEWED"; finding?: undefined };
