import { expect, test } from "vitest";
import { reactionTo } from "@/components/raccoon/mood";

const NONE = { contradicted: 0, inconclusive: 0, consistent: 0, "not-reviewed": 0, dismissed: 0 };
const reaction = (status: Parameters<typeof reactionTo>[0]["status"], counts = {}, aiCounts = {}) =>
  reactionTo({ status, counts: { ...NONE, ...counts }, aiCounts: { ...NONE, ...aiCounts } });

test.each([
  ["searches while the case is queued", reaction("QUEUED"), "search"],
  ["searches while the case runs, whatever was found so far", reaction("RUNNING", { contradicted: 2 }), "search"],
  ["shows what the rules found", reaction("SUCCEEDED", { contradicted: 1 }), "found"],
  ["shows what the AI found", reaction("SUCCEEDED", { consistent: 4 }, { contradicted: 1 }), "found"],
  ["is satisfied only when everything was checked", reaction("SUCCEEDED", { consistent: 4 }), "nothing"],
  ["does not celebrate a failed case", reaction("FAILED"), "unsure"],
  ["does not call an unfinished case clean", reaction("PARTIAL", { consistent: 4 }), "unsure"],
  ["does not call unreviewed prose clean", reaction("SUCCEEDED", { consistent: 4 }, { "not-reviewed": 1 }), "unsure"],
  ["does not call a case clean when nothing could be checked", reaction("SUCCEEDED"), "unsure"],
  ["does not call a mostly inconclusive case clean", reaction("SUCCEEDED", { consistent: 1, inconclusive: 2 }), "unsure"],
  ["rests when every contradiction was dismissed", reaction("SUCCEEDED", { dismissed: 1 }), "idle"],
])("the raccoon %s", (_, { mood }, expected) => {
  expect(mood).toBe(expected);
});

test("the number it announces adds up rules and AI", () => {
  expect(reaction("SUCCEEDED", { contradicted: 2 }, { contradicted: 1 }).line).toContain("3");
});
