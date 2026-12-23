import { expect, test } from "vitest";
import data from "../src/demo/case.json";
import { HOME_CASE } from "../src/demo/home-case";
import { buildDemoCase } from "./demo";

test("the demo case is what the engine says today", () => {
  expect(data).toEqual(buildDemoCase());
});

test("everything on the home page's evidence board is in the demo case", () => {
  const contradicted = data.claims.filter(({ outcome }) => outcome === "CONTRADICTED");
  for (const { docs } of HOME_CASE.board) {
    const match = contradicted.find(({ text }) => docs.every((line) => text.includes(line)));
    expect(match, docs.join(" ")).toBeDefined();
  }
});
