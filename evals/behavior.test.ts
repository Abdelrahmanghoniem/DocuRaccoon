import { describe, expect, it } from "vitest";
import { behaviorCases } from "./behavior";

// No prompt can fix a missing file, so this is checked apart from the AI and without one.
describe.each(behaviorCases)("$name", ({ labels }) => {
  it.each(labels)("shows the right code for: $text", ({ item, code }) => {
    expect(item?.snippets.map(({ path }) => path)).toContain(code);
  });
});
