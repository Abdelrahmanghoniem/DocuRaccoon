import type { CaseClaim } from "./claim";

interface Plain {
  /** The mismatch in words that need no technical knowledge. A behavior has its own title instead. */
  headline?: string;
  /** What can happen to someone who believes the docs. */
  matters: string;
  /** How to see it with your own eyes. */
  check: string;
  /** The two ways out. We do not know which side is right. */
  fix: string;
}

/** A mismatch in everyday words. Only what is true for every finding of its kind, so nothing here is guessed. */
export const PLAIN: Record<CaseClaim["kind"], Plain> = {
  SCRIPT: {
    headline: "The docs name a command that does not exist",
    matters: "Someone who copies this command gets an error.",
    check: "Run the command as the docs write it, or look for its name under “scripts” in package.json.",
    fix: "Correct the command in the docs, or add the script to package.json.",
  },
  ENV_VAR: {
    headline: "The docs name a setting that nothing uses",
    matters: "Someone can change this setting and nothing will happen.",
    check: "Search the project for the name of the setting. It should turn up only in the docs.",
    fix: "Remove or rename the setting in the docs, or make the code read it.",
  },
  API_ROUTE: {
    headline: "The docs name an address that does not answer",
    matters: "Someone who builds on this address gets an error.",
    check: "Call the address on a test copy of the app and look at the answer.",
    fix: "Correct the address in the docs, or add it to the code.",
  },
  VERSION: {
    headline: "The docs and the project name different versions",
    matters: "Someone may install the wrong version.",
    check: "Compare the number in the docs with the one in package.json.",
    fix: "Write the same version in the docs and in package.json.",
  },
  FILE_PATH: {
    headline: "The docs point to a file that is not there",
    matters: "Someone who follows this path finds nothing.",
    check: "Open the project and follow the path. Look for a typo or a file that was moved.",
    fix: "Point the docs to the right file, or add the missing one.",
  },
  BEHAVIOR: {
    matters: "Someone may expect the app to do something it does not do.",
    check: "Try it in the app, or compare the two sides above and decide for yourself.",
    fix: "Describe in the docs what the code does, or change the code.",
  },
};

/** A claim has no name of its own unless something was found. Then its own words are the title. */
export const titleOf = ({ finding, text }: Pick<CaseClaim, "finding" | "text">) => finding?.title ?? text.replace(/\s+/g, " ").trim();

/** What to call a claim. Only a mismatch may be called one: what could not be settled keeps the words of the docs. */
export function headlineOf(claim: Pick<CaseClaim, "finding" | "text" | "kind" | "outcome">): string {
  if (claim.outcome !== "CONTRADICTED") return titleOf({ finding: null, text: claim.text });
  return PLAIN[claim.kind].headline ?? titleOf(claim);
}
