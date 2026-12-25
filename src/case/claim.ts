import type { Answer, ClaimKind, ClaimOutcome, Severity, Verdict } from "@/generated/prisma/enums";

/** What a claim card needs to know. Rows from the database and the demo case both fit. */
export interface CaseClaim {
  id: string;
  kind: ClaimKind;
  outcome: ClaimOutcome;
  text: string;
  path: string;
  startLine: number;
  endLine: number;
  /** What the user said about it, if anything. */
  answer: Answer | null;
  finding: CaseFinding | null;
}

export interface CaseFinding {
  id: string;
  verdict: Verdict;
  severity: Severity;
  title: string;
  explanation: string;
  evidence: CaseEvidence[];
}

export interface CaseEvidence {
  id: string;
  path: string | null;
  startLine: number | null;
  endLine: number | null;
  excerpt: string | null;
  searchedFor: string | null;
  filesSearched: number | null;
}
