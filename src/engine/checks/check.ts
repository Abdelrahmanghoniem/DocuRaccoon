import type { Facts } from "../facts/types";
import type { CheckResult, Claim, Snapshot } from "../types";
import { isWebsitePage } from "../files";
import { checkApiRoute } from "./api-route";
import { checkEnvironmentVariable } from "./environment";
import { checkFilePath } from "./file-path";
import { inconclusive } from "./result";
import { checkScript } from "./script";
import { checkVersion } from "./version";

export function checkClaim(claim: Claim, facts: Facts, snapshot: Snapshot): CheckResult {
  const result = check(claim, facts, snapshot);
  if (result.outcome !== "CONTRADICTED" || !isWebsitePage(claim.path, snapshot)) return result;
  // A link on such a page still has to lead somewhere.
  if (claim.kind === "FILE_PATH" && claim.text.includes(`](${claim.written}`)) return result;
  return inconclusive(result.finding.title, "This page is written for users of the product, so it may be about the reader's own project.");
}

function check(claim: Claim, facts: Facts, snapshot: Snapshot): CheckResult {
  switch (claim.kind) {
    case "SCRIPT":
      return checkScript(claim, facts, snapshot);
    case "ENV_VAR":
      return checkEnvironmentVariable(claim, facts, snapshot);
    case "FILE_PATH":
      return checkFilePath(claim, facts, snapshot);
    case "API_ROUTE":
      return checkApiRoute(claim, facts, snapshot);
    case "VERSION":
      return checkVersion(claim, facts, snapshot);
  }
}
