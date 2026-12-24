import type { CaseClaim } from "./claim";

interface Plain {
  /** What can happen to someone who believes the docs. */
  matters: string;
  /** The two ways out. We do not know which side is right. */
  fix: string;
}

/** A contradiction in everyday words. Only what is true for every finding of its kind, so nothing here is guessed. */
export const PLAIN: Record<CaseClaim["kind"], Plain> = {
  SCRIPT: {
    matters: "Someone who copies this command gets an error.",
    fix: "Correct the command in the docs, or add the script to package.json.",
  },
  ENV_VAR: {
    matters: "Someone can set this variable and nothing will change.",
    fix: "Remove or rename the variable in the docs, or make the code read it.",
  },
  API_ROUTE: {
    matters: "Someone who calls this address gets an error.",
    fix: "Correct the address in the docs, or add the route to the code.",
  },
  VERSION: {
    matters: "Someone may install the wrong version.",
    fix: "Write the same version in the docs and in package.json.",
  },
  FILE_PATH: {
    matters: "Someone who follows this path finds nothing.",
    fix: "Point the docs to the right file, or add the missing one.",
  },
  BEHAVIOR: {
    matters: "Someone may expect the app to do something it does not do.",
    fix: "Describe in the docs what the code does, or change the code.",
  },
};
