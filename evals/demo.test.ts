import { expect, test } from "vitest";
import data from "../src/demo/case.json";
import { HOME_EXAMPLE } from "../src/demo/home-example";
import { buildDemoCase } from "./demo";

test("the demo case is what the engine says today", () => {
  expect(data).toEqual(buildDemoCase());
});

test("the home page's example is a contradiction from the demo case, with code to show", () => {
  expect(HOME_EXAMPLE).toMatchObject({ outcome: "CONTRADICTED", finding: { verdict: "VERIFIED" } });
  expect(HOME_EXAMPLE.finding!.evidence[0]!.excerpt).toBeTruthy();
});
