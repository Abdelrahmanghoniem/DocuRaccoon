import type { CheckResult, Evidence, Severity } from "../types";

export const CONSISTENT: CheckResult = { outcome: "CONSISTENT" };

export const UNREAD_SUBMODULE = "Part of the code is in a Git submodule, which was not read.";

export const contradicted = (severity: Severity, title: string, explanation: string, evidence: Evidence[]): CheckResult => ({
  outcome: "CONTRADICTED",
  finding: { verdict: "VERIFIED", severity, title, explanation, evidence },
});

export const inconclusive = (title: string, explanation: string, evidence: Evidence[] = []): CheckResult => ({
  outcome: "INCONCLUSIVE",
  finding: { verdict: "INCONCLUSIVE", severity: "LOW", title, explanation, evidence },
});
