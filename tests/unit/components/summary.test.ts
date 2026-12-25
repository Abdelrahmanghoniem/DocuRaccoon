import { expect, test } from "vitest";
import { summaryOf, verdictOn } from "@/components/case/summary";

const row = { status: "SUCCEEDED" as const, contradicted: 0, dismissed: 0 };
const none = { contradicted: 0, consistent: 0, inconclusive: 0, "not-reviewed": 0, dismissed: 0 };

test.each([
  ["a failed case shows no number", { ...row, status: "FAILED" as const }, { label: "Failed" }],
  ["a partly reviewed case is not called consistent", { ...row, status: "PARTIAL" as const }, { label: "Partly checked, 0 mismatches so far", result: "inconclusive" }],
  ["false alarms stay visible", { ...row, dismissed: 1 }, { label: "No mismatches, 1 false alarm", result: "consistent" }],
])("%s", (_, input, expected) => {
  expect(summaryOf(input)).toEqual(expected);
});

test("a case where nothing could be checked is not called clean", () => {
  expect(verdictOn(none)).toBe("Nothing in the docs could be checked against the code.");
  expect(verdictOn({ ...none, consistent: 3 })).toContain("does not prove the rest");
  expect(verdictOn({ ...none, contradicted: 1 })).toBe("1 mismatch between the docs and the code.");
});
