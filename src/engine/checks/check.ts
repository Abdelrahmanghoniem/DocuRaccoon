import type { Facts } from "../facts/types";
import type { CheckResult, Claim, Snapshot } from "../types";
import { checkApiRoute } from "./api-route";
import { checkEnvironmentVariable } from "./environment";
import { checkFilePath } from "./file-path";
import { checkScript } from "./script";
import { checkVersion } from "./version";

export function checkClaim(claim: Claim, facts: Facts, snapshot: Snapshot): CheckResult {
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
