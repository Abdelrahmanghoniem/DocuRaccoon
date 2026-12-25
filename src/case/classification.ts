import type { CaseClaim } from "./claim";

/** What a case can say about a claim. Every screen and the report use these words and no others. */
export type Classification = "contradicted" | "consistent" | "inconclusive";

export const CLASSIFICATION = {
  contradicted: { label: "Mismatch", meaning: "The docs say one thing and the code does another." },
  consistent: { label: "Match", meaning: "What was checked in the code supports the docs." },
  inconclusive: { label: "Can’t tell", meaning: "There is not enough to go on, so we leave it open instead of guessing." },
} as const satisfies Record<Classification, { label: string; meaning: string }>;

type Outcome = Pick<CaseClaim, "kind" | "outcome">;

/** A claim nobody reviewed is inconclusive. It must never pass for consistent. */
export function classificationOf({ outcome }: Pick<CaseClaim, "outcome">): Classification {
  if (outcome === "CONTRADICTED") return "contradicted";
  return outcome === "CONSISTENT" ? "consistent" : "inconclusive";
}

/** Who stands behind a classification. */
export type Verification = "rule" | "ai" | "none";

export const VERIFICATION = {
  rule: { label: "Checked by a rule", meaning: "A fixed rule compared the two. The same version of the project always gets the same answer." },
  ai: { label: "AI opinion", meaning: "An AI read both. Its quotes were found in the code, but its opinion is not proof." },
  none: { label: "Not settled", meaning: "Nothing could settle this claim, so it is left open." },
} as const satisfies Record<Verification, { label: string; meaning: string }>;

/** A rule that could not decide has verified nothing. */
export function verificationOf({ kind, outcome }: Outcome): Verification {
  if (outcome === "NOT_REVIEWED" || outcome === "PENDING") return "none";
  if (kind === "BEHAVIOR") return "ai";
  return outcome === "INCONCLUSIVE" ? "none" : "rule";
}

/** How far to trust this result, in the only terms the engine has: a rule, a judgment or neither. Never a number. */
export function confidenceIn(claim: Outcome): string {
  const isAi = claim.kind === "BEHAVIOR";
  switch (claim.outcome) {
    case "CONTRADICTED":
      return isAi
        ? "Likely. The AI argued both sides and the mismatch stood, but this is still a judgment."
        : "A fixed rule found this, and such warnings can be false alarms. Compare both sides before you change anything.";
    case "CONSISTENT":
      return isAi ? "Apparently right. This is a judgment on the code the AI was shown." : "Matched by a fixed rule, for this version of the project.";
    case "INCONCLUSIVE":
      return isAi ? "None. The AI could not settle it from the code it was shown." : "None. A rule looked, but could not decide.";
    default:
      return "None. This statement was not reviewed, so it may or may not be right.";
  }
}

export const KIND_LABEL: Record<CaseClaim["kind"], string> = {
  SCRIPT: "Command",
  ENV_VAR: "Setting",
  API_ROUTE: "Address (API)",
  VERSION: "Version",
  FILE_PATH: "File",
  BEHAVIOR: "Behavior",
};

export const SEVERITY_LABEL = { HIGH: "High", MEDIUM: "Medium", LOW: "Low" } as const;
