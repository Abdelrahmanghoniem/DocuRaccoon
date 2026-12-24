import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

interface Node {
  type: string;
  value?: string;
  url?: string;
  children?: Node[];
}

/** What a Markdown reader makes of the text: its node types, its links, and the text that is not code. */
export function mdastFrom(markdown: string) {
  const types: string[] = [];
  const urls: string[] = [];
  let prose = "";
  const visit = (node: Node) => {
    types.push(node.type);
    if (node.url) urls.push(node.url);
    if (node.type === "text") prose += `${node.value}\n`;
    node.children?.forEach(visit);
  };
  visit(fromMarkdown(markdown, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }) as Node);
  return { types, urls, prose };
}
