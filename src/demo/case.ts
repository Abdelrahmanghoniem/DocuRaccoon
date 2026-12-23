import type { CaseClaim } from "@/components/case-file/claim";
import data from "./case.json";

interface DemoCase {
  docsRead: number;
  filesRead: number;
  filesSkipped: number;
  claims: CaseClaim[];
}

/** The rule engine's real output for a small sample repository. Written by `npm run demo:build`, checked by a test. */
export const DEMO_CASE = data as DemoCase;

/** The sample repository is a folder of our own public repository, so its evidence links work. */
export const DEMO_SOURCE = {
  fullName: "Abdelrahmanghoniem/DocuRaccoon",
  commitSha: "f1dec1d89318a8a9baf1d9041f08f901ef2eacf2",
  folder: "evals/cases/next-service/repo/",
};
