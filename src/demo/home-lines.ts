import type { CaseClaim } from "@/case/claim";
import { DEMO_CASE } from "./case";

const LINES = [3, 7, 13, 14, 27, 28];

export interface HomeLine {
  line: number;
  claim: CaseClaim;
}

/** The README lines a visitor can question on the home page. All of it is taken from the demo case, never written by hand. */
export const HOME_LINES: HomeLine[] = LINES.map((line) => {
  const claims = DEMO_CASE.claims.filter(({ path, startLine }) => path === "README.md" && startLine === line);
  return { line, claim: claims.find(({ outcome }) => outcome === "CONTRADICTED") ?? claims[0]! };
});
