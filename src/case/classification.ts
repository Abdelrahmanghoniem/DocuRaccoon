import type { CaseClaim } from "./claim";

/** What a case can say about a claim. Every screen and the report use these three words and no others. */
export type Classification = "contradicted" | "consistent" | "inconclusive";

export const CLASSIFICATION = {
  contradicted: { label: "Contradicted", meaning: "Evidence shows that the docs and the code disagree." },
  consistent: { label: "Consistent", meaning: "The evidence supports the docs, within what was inspected." },
  inconclusive: { label: "Inconclusive", meaning: "Not enough evidence to say whether the docs are right." },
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
  rule: { label: "Rule verified", meaning: "A fixed rule compared the two. The same commit always gives the same answer." },
  ai: { label: "AI assessed", meaning: "An AI read both. Its quotes were found in the code, but its opinion is not proof." },
  none: { label: "Not verified", meaning: "Nothing could settle this claim, so it is left open." },
} as const satisfies Record<Verification, { label: string; meaning: string }>;

/** A rule that could not decide has verified nothing. */
export function verificationOf({ kind, outcome }: Outcome): Verification {
  if (outcome === "NOT_REVIEWED" || outcome === "PENDING") return "none";
  if (kind === "BEHAVIOR") return "ai";
  return outcome === "INCONCLUSIVE" ? "none" : "rule";
}

/** How far to trust this result, in the only terms the engine has: proof, judgment or neither. Never a number. */
export function confidenceIn(claim: Outcome): string {
  const isAi = claim.kind === "BEHAVIOR";
  switch (claim.outcome) {
    case "CONTRADICTED":
      return isAi
        ? "Likely. The AI argued both sides and the contradiction stood, but this is still a judgment."
        : "Proven for this commit by a fixed rule.";
    case "CONSISTENT":
      return isAi ? "Apparently right. This is a judgment on the code the AI was shown." : "Matched by a fixed rule, for this commit.";
    case "INCONCLUSIVE":
      return isAi ? "None. The AI could not settle it from the code it was shown." : "None. A rule looked, but could not decide.";
    default:
      return "None. This statement was not reviewed, so it may or may not be right.";
  }
}

export const KIND_LABEL: Record<CaseClaim["kind"], string> = {
  SCRIPT: "Script",
  ENV_VAR: "Environment variable",
  API_ROUTE: "API route",
  VERSION: "Version",
  FILE_PATH: "File path",
  BEHAVIOR: "Behavior",
};

export const SEVERITY_LABEL = { HIGH: "High", MEDIUM: "Medium", LOW: "Low" } as const;
