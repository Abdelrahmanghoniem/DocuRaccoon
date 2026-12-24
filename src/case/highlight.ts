export interface Piece {
  text: string;
  isMarked: boolean;
}

/** Punctuation around a word in a sentence. Brackets inside a route or a version stay. */
const EDGES = /^["'`“”(]+|["'`“”),.;:!?]+$/g;

/** Words of a finding that look like code: a route, a version, a name in capitals. Plain English is left alone. */
function termsIn(sentence: string): string[] {
  const words = sentence.split(/\s+/).map((word) => word.replace(EDGES, ""));
  return [...new Set(words)].filter((word) => /\d/.test(word) || (word.length > 2 && (/[:/_.@-]/.test(word) || /^[A-Z]+$/.test(word))));
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Splits an excerpt so that the words the finding is about can be marked. It only ever marks text that is in the excerpt,
 * and never changes it.
 */
export function highlight(excerpt: string, finding: string): Piece[] {
  // Longest first, so "/api/orders/:id" wins over a shorter term inside it.
  const terms = termsIn(finding).sort((a, b) => b.length - a.length);
  if (terms.length === 0) return [{ text: excerpt, isMarked: false }];
  const pattern = new RegExp(`(?<![\\w])(${terms.map(escape).join("|")})(?![\\w])`, "g");
  return excerpt
    .split(pattern)
    .map((text, index) => ({ text, isMarked: index % 2 === 1 }))
    .filter(({ text }) => text !== "");
}

/** The excerpt's lines with their real numbers, or without numbers when the stored text is not one line per line. */
export function numberedLines(excerpt: string, startLine: number, endLine: number): { number?: number; text: string }[] {
  const lines = excerpt.split("\n");
  const isExact = lines.length === endLine - startLine + 1;
  return lines.map((text, index) => ({ text, number: isExact ? startLine + index : undefined }));
}
