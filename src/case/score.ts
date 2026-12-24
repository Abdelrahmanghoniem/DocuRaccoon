import { verificationOf } from "./classification";
import type { CaseClaim } from "./claim";

export interface Score {
  right: number;
  total: number;
}

type Answered = Pick<CaseClaim, "kind" | "outcome" | "answer">;

/** Whether the user agrees with a result. Undefined when nobody answered, or when there was no result to agree with. */
export function isRight({ outcome, answer }: Answered): boolean | undefined {
  if (!answer) return undefined;
  if (outcome === "CONTRADICTED") return answer === "DOCS_WRONG";
  return outcome === "CONSISTENT" ? answer === "DOCS_RIGHT" : undefined;
}

/** How often the user agreed, for rules and AI apart: one is proof, the other an opinion. */
export function scoreOf(claims: Answered[]): Record<"rule" | "ai", Score> {
  const score = { rule: { right: 0, total: 0 }, ai: { right: 0, total: 0 } };
  for (const claim of claims) {
    const verdict = isRight(claim);
    const by = verificationOf(claim);
    if (verdict === undefined || by === "none") continue;
    score[by].total++;
    if (verdict) score[by].right++;
  }
  return score;
}
