import { expect, test } from "vitest";
import data from "../src/demo/case.json";
import { HOME_LINES } from "../src/demo/home-lines";
import { buildDemoCase } from "./demo";

test("the demo case is what the engine says today", () => {
  expect(data).toEqual(buildDemoCase());
});

test("every contradiction on the home page was proven by a rule and has evidence to show", () => {
  const contradicted = HOME_LINES.filter(({ claim }) => claim.outcome === "CONTRADICTED");
  expect(contradicted).toHaveLength(4);
  for (const { claim } of contradicted) {
    expect(claim.finding?.verdict).toBe("VERIFIED");
    expect(claim.finding?.evidence.length).toBeGreaterThan(0);
  }
});
