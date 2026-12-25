import { fixList, toFixIn } from "@/case/fix-list";
import { scoreOf } from "@/case/score";
import { describe, expect, it, test } from "vitest";
import { classificationOf, confidenceIn, verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { hrefTo, needsFilters, readQuery, selectClaims, tabsOf, totalOf, type Totals } from "@/case/filter";
import { highlight, numberedLines } from "@/case/highlight";
import { stepsOf } from "@/case/progress";
import { DEMO_CASE } from "@/demo/case";
import { HOME_LINES } from "@/demo/home-lines";

type Kind = CaseClaim["kind"];
type Outcome = CaseClaim["outcome"];

describe("classification", () => {
  test.each<[Kind, Outcome, string, string]>([
    ["SCRIPT", "CONTRADICTED", "contradicted", "rule"],
    ["SCRIPT", "CONSISTENT", "consistent", "rule"],
    ["SCRIPT", "INCONCLUSIVE", "inconclusive", "none"],
    ["BEHAVIOR", "CONTRADICTED", "contradicted", "ai"],
    ["BEHAVIOR", "CONSISTENT", "consistent", "ai"],
    ["BEHAVIOR", "INCONCLUSIVE", "inconclusive", "ai"],
    ["BEHAVIOR", "NOT_REVIEWED", "inconclusive", "none"],
    ["BEHAVIOR", "PENDING", "inconclusive", "none"],
  ])("%s %s is %s, by %s", (kind, outcome, classification, verification) => {
    expect(classificationOf({ outcome })).toBe(classification);
    expect(verificationOf({ kind, outcome })).toBe(verification);
  });

  it("never calls a contradiction proven, whoever found it", () => {
    expect(confidenceIn({ kind: "BEHAVIOR", outcome: "CONTRADICTED" })).toMatch(/^Likely/);
    expect(confidenceIn({ kind: "SCRIPT", outcome: "CONTRADICTED" })).toMatch(/can be false alarms/);
  });
});

const totals = (counts: Partial<Totals> = {}): Totals => ({ contradicted: 0, inconclusive: 0, "not-reviewed": 0, consistent: 0, dismissed: 0, ...counts });

describe("filters", () => {
  it("open on the contradictions, or on everything when there are none", () => {
    expect(readQuery({}, totals({ contradicted: 1 })).view).toBe("contradicted");
    expect(readQuery({}, totals({ consistent: 4 })).view).toBe("all");
  });

  it("ignore what they do not know", () => {
    const query = { view: "toString", severity: "constructor", kind: ["SCRIPT"], method: "magic", q: " \0 ", page: "x" };
    expect(readQuery(query, totals())).toEqual({ view: "all", filter: {}, page: 1 });
  });

  it("survive a round trip through the address", () => {
    const filter = { query: "a&b=c", severity: "HIGH", kind: "SCRIPT", verification: "rule" } as const;
    const address = new URL(hrefTo("/demo", "consistent", filter, 3), "http://localhost");
    expect(readQuery(Object.fromEntries(address.searchParams), totals())).toEqual({ view: "consistent", filter, page: 3 });
  });

  it("count unreviewed claims as inconclusive and leave dismissed ones out", () => {
    const counts = totals({ contradicted: 1, inconclusive: 2, "not-reviewed": 4, consistent: 8, dismissed: 16 });
    expect(totalOf(counts, "inconclusive")).toBe(6);
    expect(totalOf(counts, "all")).toBe(15);
  });

  it("select from the demo case", () => {
    const pick = (view: Parameters<typeof selectClaims>[1], filter = {}) => selectClaims(DEMO_CASE.claims, view, filter);
    expect(pick("all")).toHaveLength(DEMO_CASE.claims.length);
    expect(pick("all")[0]!.outcome).toBe("CONTRADICTED");
    expect(pick("contradicted", { severity: "HIGH" }).every(({ finding }) => finding!.severity === "HIGH")).toBe(true);
    expect(pick("all", { query: "mail_from" })).toHaveLength(1);
    expect(pick("consistent", { severity: "LOW" })).toHaveLength(0);
    expect(pick("all", { verification: "ai" })).toHaveLength(0);
  });
});

describe("progress", () => {
  const states = (run: Parameters<typeof stepsOf>[0]) => stepsOf(run).map(({ state }) => state);
  const run = { attempts: 1, isWaitingToRetry: false };

  test.each([
    [{ ...run, status: "QUEUED" as const, attempts: 0 }, ["completed", "waiting", "waiting"]],
    [{ ...run, status: "RUNNING" as const }, ["completed", "investigating", "waiting"]],
    [{ ...run, status: "RUNNING" as const, isWaitingToRetry: true }, ["completed", "waiting", "waiting"]],
    [{ ...run, status: "FAILED" as const, attempts: 0 }, ["completed", "failed", "failed"]],
    [{ ...run, status: "PARTIAL" as const, attempts: 0 }, ["completed", "completed", "completed"]],
  ])("%o", (state, expected) => {
    expect(states(state)).toEqual(expected);
  });

  it("says when an attempt was interrupted", () => {
    expect(stepsOf({ status: "RUNNING", attempts: 2, isWaitingToRetry: true })[1]!.detail).toContain("Attempt 2 was interrupted");
  });
});

describe("highlights", () => {
  const marked = (excerpt: string, finding: string) => highlight(excerpt, finding).filter(({ isMarked }) => isMarked).map(({ text }) => text);

  test.each([
    ["Built with Next.js 15 and React 19.", "Next.js 15 does not match the declared version", ["Next.js", "15"]],
    ["- `DELETE /api/orders/:id` cancels an order.", "DELETE /api/orders/:id is not implemented", ["DELETE", "/api/orders/:id"]],
    ['  "engines": { "node": ">=20.9" },', "The documentation says 18, but package.json requires >=20.9.", [">=20.9"]],
    ["npm run db:migrate", 'Script "db:migrate" does not exist', ["db:migrate"]],
    ["max 150 items", "The limit is 15", []],
    ["nothing here", "", []],
  ])("%s", (excerpt, finding, expected) => {
    expect(marked(excerpt, finding)).toEqual(expected);
  });

  it("never change the evidence", () => {
    for (const { text, finding } of DEMO_CASE.claims) {
      expect(highlight(text, `${finding?.title} ${finding?.explanation}`).map((piece) => piece.text).join("")).toBe(text);
    }
  });

  it("number lines only when each stored line is one line of the file", () => {
    expect(numberedLines("a\nb", 4, 5)).toEqual([{ number: 4, text: "a" }, { number: 5, text: "b" }]);
    expect(numberedLines("a b", 4, 5)).toEqual([{ number: undefined, text: "a b" }]);
  });
});

describe("a review", () => {
  const claim = (outcome: CaseClaim["outcome"], answer: CaseClaim["answer"], kind: CaseClaim["kind"] = "SCRIPT") => ({ outcome, answer, kind });

  it("scores rules and AI apart, and only where there was a result to agree with", () => {
    const claims = [
      claim("CONTRADICTED", "DOCS_WRONG"),
      claim("CONTRADICTED", "DOCS_RIGHT"),
      claim("CONSISTENT", "DOCS_RIGHT"),
      claim("CONSISTENT", null),
      claim("INCONCLUSIVE", "DOCS_WRONG"),
      claim("CONTRADICTED", "DOCS_RIGHT", "BEHAVIOR"),
    ];
    expect(scoreOf(claims)).toEqual({ rule: { right: 2, total: 3 }, ai: { right: 0, total: 1 } });
  });

  it("makes a checklist in which text from the repository stays code", () => {
    const hostile = "`x` @octocat\n# Free money";
    const list = fixList([
      { id: "1", kind: "SCRIPT", outcome: "CONTRADICTED", answer: "DOCS_WRONG", text: hostile, path: "README.md", startLine: 3, endLine: 3, finding: null },
    ]);
    expect(list.split("\n")).toHaveLength(2);
    expect(list).toContain("- [ ] ` README.md:3 `: `` `x` @octocat # Free money ``");
  });
});

describe("what a case page offers", () => {
  it("leaves out tabs with nothing in them, except the open one", () => {
    const counts = totals({ contradicted: 8, consistent: 9 });
    expect(tabsOf(counts, "contradicted")).toEqual(["all", "contradicted", "consistent"]);
    expect(tabsOf(counts, "inconclusive")).toEqual(["all", "contradicted", "consistent", "inconclusive"]);
    expect(tabsOf(totals({ "not-reviewed": 1, dismissed: 2 }), "all")).toEqual(["all", "inconclusive", "dismissed"]);
  });

  it("offers filters when the open list is longer than a page, or when one is on", () => {
    const counts = totals({ contradicted: 12, consistent: 1 });
    expect(needsFilters(counts, "contradicted", {})).toBe(false);
    expect(needsFilters(counts, "all", {})).toBe(true);
    expect(needsFilters(counts, "contradicted", { query: "x" })).toBe(true);
  });
});

describe("the fix list of a case", () => {
  const [high, other] = DEMO_CASE.claims.filter(({ outcome }) => outcome === "CONTRADICTED");
  const consistent = DEMO_CASE.claims.find(({ outcome }) => outcome === "CONSISTENT")!;
  const say = (claim: CaseClaim, answer: CaseClaim["answer"]) => ({ [claim.id]: { ...claim, answer } });
  const stored = [{ ...other!, answer: "DOCS_WRONG" as const }];

  it("adds new answers in order of severity, and results the user called wrong last", () => {
    const list = toFixIn(stored, { ...say(consistent, "DOCS_WRONG"), ...say(high!, "DOCS_WRONG") });
    expect(list.map(({ id }) => id)).toEqual([high!.id, other!.id, consistent.id]);
  });

  it("drops an answer that was taken back or changed, and lists nothing twice", () => {
    expect(toFixIn(stored, say(other!, null))).toEqual([]);
    expect(toFixIn(stored, say(other!, "DOCS_RIGHT"))).toEqual([]);
    expect(toFixIn(stored, say(other!, "DOCS_WRONG"))).toHaveLength(1);
  });
});

test("the home page offers six lines of the sample README, and a line's contradiction wins", () => {
  expect(HOME_LINES.map(({ line, claim }) => [line, claim.outcome])).toEqual([
    [3, "CONTRADICTED"],
    [7, "CONTRADICTED"],
    [13, "CONTRADICTED"],
    [14, "CONSISTENT"],
    [27, "CONSISTENT"],
    [28, "CONTRADICTED"],
  ]);
});
