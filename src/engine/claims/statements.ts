import { locate } from "../locate";
import type { SourceFile, Statement } from "../types";
import { NOT_CURRENT } from "./extract";
import { parseDocument, type Document, type Fragment } from "./markdown";

const MIN_WORDS = 5;
const MAX_LENGTH = 400;
const SENTENCE_END = /(?<=[.!?])\s+(?=[A-Z0-9"'(/])/;

/** Tells the reader what to do instead of saying what the code does. */
const INSTRUCTION =
  /^(please|first|then|next|now|to|if you|you (can|may|should|need|must|will)|we |let'?s|note|run|install|create|add|set|open|see|click|copy|clone|go|use|visit|start|stop|choose|select|make|check|read|write|edit|update|fill|generate|register|deploy|push|commit|try|follow|download|import|export|replace|change|configure|enable|disable|navigate|contribut\w*|thanks?)\b/i;
const NOT_A_FACT = /\?$|\b(we recommend|feel free|should be able|in the future|roadmap|might|maybe|probably)\b/i;
/** Words of statements that code can prove wrong: limits, conditions, order and effects. */
const CHECKABLE =
  /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|once|twice|only|always|never|must|cannot|can't|default|every|each|before|after|until|unless|without|automatically|at (most|least)|max\w*|min\w*|limit\w*|expir\w*|retr(y|ies|ied)|requir\w*|reject\w*|return\w*|stor(e|es|ed)|encrypt\w*|hash\w*|send\w*|sent|delet\w*|remov\w*|validat\w*|cach\w*|logs?|logged|block\w*|redirect\w*|sort\w*|filter\w*|ignor\w*|allow\w*|accept\w*|sign(s|ed)|refresh\w*|case[- ](in)?sensitive|public|private|read-only)\b/i;
const MARKUP = /[\s*_`[\]\\|]/g;

/** Sentences about present behaviour that code could contradict. */
export function extractStatements(file: SourceFile): Statement[] {
  const document = parseDocument(file);
  const statements = new Map<string, Statement>();
  for (const fragment of document.fragments) {
    if (fragment.type !== "prose" || fragment.value === fragment.heading) continue;
    if (NOT_CURRENT.test(fragment.heading)) continue;
    for (const sentence of fragment.value.split(SENTENCE_END)) {
      const text = sentence.replace(/\s+/g, " ").trim();
      if (!isStatement(text) || statements.has(text)) continue;
      statements.set(text, { kind: "BEHAVIOR", text, heading: fragment.heading, path: file.path, ...linesOf(document, fragment, text) });
    }
  }
  return [...statements.values()];
}

const isStatement = (text: string) =>
  text.length <= MAX_LENGTH &&
  text.split(" ").length >= MIN_WORDS &&
  CHECKABLE.test(text) &&
  !INSTRUCTION.test(text) &&
  !NOT_A_FACT.test(text) &&
  !NOT_CURRENT.test(text);

/** The lines of the sentence, or of its whole paragraph when links hide where it starts. */
function linesOf(document: Document, { line, endLine }: Fragment, text: string) {
  const found = locate(document.lines.slice(line - 1, endLine), text, MARKUP);
  return found ? { startLine: line + found.first, endLine: line + found.last } : { startLine: line, endLine };
}
