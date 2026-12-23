import { isCode, linesOf } from "./files";
import type { SourceFile } from "./types";

/** Part of a file, as it is shown to the judge. */
export interface Snippet {
  path: string;
  startLine: number;
  lines: string[];
}

const MAX_LINES = 24;
const MAX_CHARACTERS = 1_000;
/** Longer lines are cut when they are searched and when they are shown. */
export const MAX_LINE_LENGTH = 200;
// Larger files are generated or minified. The other caps bound the work a hostile repository can cause.
const MAX_FILE_LENGTH = 200_000;
const MAX_WINDOWS = 10_000;

const TEST_OR_TYPES = /\.(test|spec|stories|d)\.[cm]?[jt]sx?$/;
const GENERATED = /(^|\/)(__generated__|generated|dist|build|out|coverage)\//;
const isSearched = ({ path, content }: SourceFile) =>
  !GENERATED.test(path) &&
  (isCode(path) || /\.(prisma|sql)$/.test(path)) && !TEST_OR_TYPES.test(path) && content.length <= MAX_FILE_LENGTH;

const COMMON = new Set(
  "the and for are was were that this with from into when then than not but its it's they them their there have has had can will would should may one per all any each other also about which who what how use used uses using user users app import export const let var function return async await new null undefined true false string number type interface class default if else try catch throw error".split(" "),
);
const NUMBERS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", once: "1", twice: "2" };

/** Brings "retries", "retried" and "retry" to one form. */
const stem = (word: string) => (word.length > 3 ? word.replace(/(ing|ed|es|s|e)$/, "").replace(/y$/, "i") : word);

function termsOf(text: string): string[] {
  const words = text.match(/[A-Za-z][A-Za-z0-9]*|\d+/g) ?? [];
  return words.flatMap((word) => {
    const parts = word.split(/(?<=[a-z0-9])(?=[A-Z])/).map((part) => part.toLowerCase());
    const whole = word.toLowerCase();
    return (parts.length > 1 ? [whole, ...parts] : parts).flatMap((part) => {
      if (NUMBERS[part]) return [NUMBERS[part]];
      return COMMON.has(part) || (part.length < 3 && !/^\d/.test(part)) ? [] : [stem(part)];
    });
  });
}

/** Overlapping windows, so a rule and the constant above it usually appear together. */
function windowsOf(file: SourceFile): Snippet[] {
  const lines = linesOf(file.content);
  const windows: Snippet[] = [];
  for (let start = 0; start < lines.length; ) {
    let end = start;
    let size = 0;
    while (end < lines.length && end - start < MAX_LINES) {
      size += Math.min(lines[end]!.length, MAX_LINE_LENGTH);
      if (size > MAX_CHARACTERS && end > start) break;
      end++;
    }
    windows.push({ path: file.path, startLine: start + 1, lines: lines.slice(start, end) });
    if (end === lines.length) break;
    start += Math.max(1, Math.ceil((end - start) * 0.6));
  }
  return windows;
}

const isOverlapping = (a: Snippet, b: Snippet) =>
  a.path === b.path && a.startLine < b.startLine + b.lines.length && b.startLine < a.startLine + a.lines.length;

/** Prepares keyword search (BM25) over the code. No embeddings: identifiers and numbers carry most of the meaning. */
export function indexCode(files: SourceFile[]) {
  const windows = files.filter(isSearched).flatMap(windowsOf).slice(0, MAX_WINDOWS);
  const occurrences = new Map<string, Map<number, number>>();
  const lengths = windows.map((window, index) => {
    // The path often names the subject better than the code does.
    const terms = termsOf(`${window.path} ${window.lines.map((line) => line.slice(0, MAX_LINE_LENGTH)).join("\n")}`);
    for (const term of terms) {
      const counts = occurrences.get(term) ?? new Map<number, number>();
      occurrences.set(term, counts.set(index, (counts.get(index) ?? 0) + 1));
    }
    return terms.length;
  });
  const averageLength = lengths.reduce((sum, length) => sum + length, 0) / (lengths.length || 1);

  /** The best windows for the text, best first. Empty when nothing shares at least two of its words. */
  return function search(text: string, limit: number): { score: number; snippets: Snippet[] } {
    const scores = new Map<number, { score: number; matches: number }>();
    const terms = new Set(termsOf(text));
    for (const term of terms) {
      const counts = occurrences.get(term);
      if (!counts) continue;
      const rarity = Math.log(1 + (windows.length - counts.size + 0.5) / (counts.size + 0.5));
      for (const [index, count] of counts) {
        const entry = scores.get(index) ?? { score: 0, matches: 0 };
        entry.score += (rarity * count * 2.2) / (count + 1.2 * (0.25 + (0.75 * lengths[index]!) / averageLength));
        entry.matches++;
        scores.set(index, entry);
      }
    }
    const ranked = [...scores].filter(([, { matches }]) => matches >= 2).sort((a, b) => b[1].score - a[1].score || a[0] - b[0]);
    const snippets: Snippet[] = [];
    for (const [index] of ranked) {
      if (snippets.length === limit) break;
      const candidate = windows[index]!;
      if (!snippets.some((chosen) => isOverlapping(chosen, candidate))) snippets.push(candidate);
    }
    // Long sentences match more words. Dividing keeps them from always ranking above short, specific ones.
    return { score: (ranked[0]?.[1].score ?? 0) / Math.sqrt(terms.size || 1), snippets };
  };
}
