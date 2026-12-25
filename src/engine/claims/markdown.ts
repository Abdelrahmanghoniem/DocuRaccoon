import type { Nodes, Parents, Table, TableRow } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { toString } from "mdast-util-to-string";
import { gfm } from "micromark-extension-gfm";
import { visitParents } from "unist-util-visit-parents";
import { linesOf } from "../files";
import type { SourceFile } from "../types";

/** A piece of documentation with the exact line it is on and the prose around it. */
export interface Fragment {
  type: "prose" | "inlineCode" | "codeLine" | "link";
  value: string;
  line: number;
  /** Prose can span several lines. Everything else is on one. */
  endLine: number;
  /** Code block language, lower case. */
  language?: string;
  /** The sentence or table row the fragment belongs to. */
  context: string;
  heading: string;
  /** Inside a link. What it names is wherever the link leads, and the link itself is checked. */
  isLinkText: boolean;
}

export interface Document {
  path: string;
  lines: string[];
  fragments: Fragment[];
  /** Whole fenced blocks, for checks that need more than one line. */
  codeBlocks: string[];
}

// No real statement is this long. The cap bounds the work hostile input can cause.
const MAX_FRAGMENT_LENGTH = 5_000;
const PROSE_BLOCKS = new Set(["paragraph", "heading", "tableRow"]);

function rowContext(row: TableRow, table: Table): string {
  const text = (cells: TableRow) => cells.children.map((cell) => toString(cell)).join(" ");
  const header = table.children[0];
  return header && header !== row ? `${text(header)}: ${text(row)}` : text(row);
}

export function parseDocument({ path, content }: SourceFile): Document {
  const lines = linesOf(content);
  const document: Document = { path, lines, fragments: [], codeBlocks: [] };
  const tree = fromMarkdown(content, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  let heading = "";

  // Cached per block: a paragraph with many code spans would otherwise be rebuilt for each of them.
  const contexts = new Map<Nodes, string>();
  const cached = (block: Nodes, build: () => string): string => {
    const known = contexts.get(block);
    if (known !== undefined) return known;
    const context = build().slice(0, MAX_FRAGMENT_LENGTH);
    contexts.set(block, context);
    return context;
  };
  const contextOf = (node: Nodes, ancestors: Parents[]): string => {
    const chain: Nodes[] = [...ancestors, node];
    const row = chain.findLast((item) => item.type === "tableRow");
    const table = chain.findLast((item) => item.type === "table");
    if (row && table) return cached(row, () => rowContext(row, table));
    const block = chain.findLast((item) => item.type === "paragraph" || item.type === "heading");
    return block ? cached(block, () => toString(block)) : "";
  };

  visitParents(tree, (node, ancestors) => {
    const line = node.position?.start.line;
    if (line === undefined) return;
    if (node.type === "heading") heading = toString(node);
    const add = (type: Fragment["type"], value: string, at = line, language?: string) => {
      if (value.length > MAX_FRAGMENT_LENGTH) return;
      const endLine = type === "prose" ? node.position!.end.line : at;
      document.fragments.push({ type, value, line: at, endLine, language, context: contextOf(node, ancestors), heading, isLinkText: ancestors.some(({ type }) => type === "link" || type === "linkReference") });
    };

    if (node.type === "code") {
      document.codeBlocks.push(node.value);
      const isFenced = /(`{3}|~{3})/.test(lines[line - 1] ?? "");
      node.value.split(/\r?\n/).forEach((value, index) => {
        add("codeLine", value, line + index + (isFenced ? 1 : 0), (node.lang ?? "").toLowerCase());
      });
    } else if (node.type === "inlineCode") add("inlineCode", node.value);
    else if (node.type === "link" || node.type === "image" || node.type === "definition") add("link", node.url);
    else if (PROSE_BLOCKS.has(node.type)) {
      const text = node.type === "tableRow" ? node.children.map((cell) => toString(cell)).join(" ") : toString(node);
      add("prose", text);
    }
  });
  return document;
}
