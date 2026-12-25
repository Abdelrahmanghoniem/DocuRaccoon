import { expect, test } from "vitest";
import { returnTo, withReturn } from "@/components/auth/return-to";

const SITE = "https://docs.example";

test.each([
  ["a page of this site", "https://docs.example/cases/1?view=all", "/cases/1?view=all"],
  ["a path", "/repositories", "/repositories"],
  ["nothing", undefined, "/cases"],
  ["two values", ["/a", "/b"], "/cases"],
  ["another site", "https://evil.example/cases", "/cases"],
  ["another site without a protocol", "//evil.example", "/cases"],
  ["another site behind backslashes", "/\\evil.example", "/cases"],
  ["a path that reads as another site", "https://docs.example//evil.example", "/cases"],
  ["a script", "javascript:alert(1)", "/cases"],
  ["the log in page itself", "/sign-in?redirect_url=/x", "/cases"],
])("%s leads to the right place", (_, value, expected) => {
  expect(returnTo(value, SITE)).toBe(expected);
});

test("the destination survives a switch between log in and sign up", () => {
  const url = new URL(withReturn("/sign-up", "/cases/1?view=all&page=2"), SITE);
  expect(returnTo(url.searchParams.get("redirect_url")!, SITE)).toBe("/cases/1?view=all&page=2");
  expect(withReturn("/sign-up", "/cases")).toBe("/sign-up");
});
