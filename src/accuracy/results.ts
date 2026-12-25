/**
 * What our own tests found. The home page and /accuracy show these numbers and no others. How they were measured
 * is in docs/accuracy.md, and every report of the last round in docs/accuracy-round-7.md. Change them only after measuring again.
 */
export const MEASURED = "25 December 2026";

/** The last round: projects drawn at random that no version of the rules had seen. */
export const ROUND = { projects: 30, statements: 7660, matches: 6871, cannotTell: 684, mismatches: 105, realMismatches: 89 };

/** Of the matches, a random sample was compared with the code. Right means that what the line names exists, not that the whole sentence is true. */
export const MATCHES_CHECKED = { checked: 150, right: 149 };

/**
 * Every mismatch was compared with the code. Here the same mistake counts once per project: one project repeats 13 broken links in
 * six translations, and counting those 78 times would make the warnings look better than they are.
 */
export const WARNINGS = { different: 36, real: 21 };

/** "Can't tell" counts as not right. Documents and sentences that the rules skip are not in it at all; docs/accuracy.md lists them. */
export const OVERALL_RIGHT = Math.floor((100 * (ROUND.matches * (MATCHES_CHECKED.right / MATCHES_CHECKED.checked) + ROUND.realMismatches)) / ROUND.statements);

/** Mistakes that we put into the docs of the same projects, one at a time. */
export const PLANTED = [
  { kind: "File names", found: 3690, unsure: 1149, missed: 0 },
  { kind: "Commands", found: 218, unsure: 131, missed: 0 },
  { kind: "Version numbers", found: 34, unsure: 13, missed: 0 },
  { kind: "Settings", found: 19, unsure: 876, missed: 0 },
  { kind: "Web addresses", found: 1, unsure: 644, missed: 0 },
];

const sumOf = (part: "found" | "unsure" | "missed") => PLANTED.reduce((sum, item) => sum + item[part], 0);
export const PLANTED_TOTAL = { found: sumOf("found"), missed: sumOf("missed"), all: sumOf("found") + sumOf("unsure") + sumOf("missed") };

/** The AI, on statements about two small projects that we wrote for this test. */
export const AI = { statements: 20, wrong: 8, found: 5 };
