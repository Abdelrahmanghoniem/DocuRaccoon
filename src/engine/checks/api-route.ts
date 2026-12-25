import { excerpt, isCode } from "../files";
import type { Facts, RouteFact } from "../facts/types";
import type { CheckResult, ClaimOf, Snapshot } from "../types";
import { CONSISTENT, contradicted, inconclusive, UNREAD_SUBMODULE } from "./result";

const segmentsOf = (route: string) => route.split("/").filter(Boolean);
const isParameter = (segment: string) => /^([:{[<]|\$\{)/.test(segment);

function matches(documented: string[], actual: string[]): boolean {
  const wildcard = actual.indexOf("*");
  if (wildcard >= 0) return documented.length >= wildcard && matches(documented.slice(0, wildcard), actual.slice(0, wildcard));
  return documented.length === actual.length && actual.every((segment, i) => segment === documented[i] || isParameter(segment));
}

/** Whether only names of parameters or their values differ. Another word may be a mistake that a parameter would swallow. */
function isSameAddress(documented: string[], actual: string[]): boolean {
  const length = Math.min(documented.length, actual.length);
  const written = documented.slice(-length);
  return actual.slice(-length).every((segment, i) => {
    const other = written[i]!;
    return segment === other || (isParameter(segment) && (isParameter(other) || /^\d+$/.test(other)));
  });
}

/**
 * Docs often leave out a shared prefix such as /api, and routers may be mounted under one. What is left must share a
 * word: "/:id" on its own fits the end of every route and proves nothing.
 */
function matchesWithPrefix(documented: string[], actual: string[]): boolean {
  if (matches(documented, actual)) return true;
  const length = Math.min(documented.length, actual.length);
  const [written, found] = [documented.slice(-length), actual.slice(-length)];
  return length > 0 && matches(written, found) && found.some((segment, i) => segment === written[i] && !isParameter(segment));
}

export function checkApiRoute({ method, route }: ClaimOf<"API_ROUTE">, facts: Facts, snapshot: Snapshot): CheckResult {
  const documented = segmentsOf(route);
  const accepts = (fact: RouteFact) => fact.method === method || fact.method === "ANY";
  const related = facts.routes.filter((fact) => matchesWithPrefix(documented, segmentsOf(fact.route)));
  const title = `${method} ${route} is not implemented`;
  const served = related.filter(accepts);
  if (served.some((fact) => isSameAddress(documented, segmentsOf(fact.route)))) return CONSISTENT;
  if (served.length > 0) {
    const explanation = `A more general route, ${served[0]!.route}, could answer this address. Whether it does cannot be told from its name.`;
    return inconclusive(title, explanation, [excerpt(snapshot, served[0]!.location)]);
  }
  const skipped = snapshot.skipped.filter((file) => isCode(file.path)).length;
  if (facts.unresolvedRoutes) {
    return inconclusive(title, "Some routes are mounted or rewritten in a way that cannot be resolved from syntax.", [
      excerpt(snapshot, facts.unresolvedRoutes),
    ]);
  }
  if (snapshot.submodules.length > 0) return inconclusive(title, UNREAD_SUBMODULE);
  if (skipped > 0) return inconclusive(title, `${skipped} code files could not be searched.`);

  const samePath = facts.routes.filter((fact) => matches(documented, segmentsOf(fact.route)));
  const searchedFor = `handler for ${method} ${route}`;
  const filesSearched = snapshot.files.filter((file) => isCode(file.path)).length;
  const absence = { kind: "ABSENCE", searchedFor, filesSearched, filesSkipped: 0 } as const;
  if (samePath.length > 0) {
    const methods = [...new Set(samePath.map((fact) => fact.method))].join(", ");
    return contradicted("HIGH", title, `The route exists, but it only handles ${methods}.`, [
      absence,
      ...samePath.map((fact) => excerpt(snapshot, fact.location)),
    ]);
  }
  // Docs may describe another service. Only a path that starts like one of ours is a claim about this code.
  if (!facts.routes.some((fact) => segmentsOf(fact.route)[0] === documented[0])) {
    return inconclusive(title, "No route in this repository starts like this one. It may belong to another service.");
  }
  return contradicted("HIGH", title, `No handler in the repository matches ${route}.`, [absence]);
}
