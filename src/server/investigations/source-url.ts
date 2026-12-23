interface Source {
  fullName: string;
  commitSha: string;
}

/** The exact lines in the pinned commit, so anyone with access can check them. */
export function sourceUrl({ fullName, commitSha }: Source, path: string, startLine: number, endLine: number): string {
  // Parentheses are common in Next.js paths and would end a Markdown link early.
  const encode = (part: string) => encodeURIComponent(part).replace(/[()]/g, (character) => (character === "(" ? "%28" : "%29"));
  const lines = endLine > startLine ? `L${startLine}-L${endLine}` : `L${startLine}`;
  // GitHub renders Markdown, which has no line anchors, unless asked for the plain file.
  return `https://github.com/${fullName}/blob/${commitSha}/${path.split("/").map(encode).join("/")}?plain=1#${lines}`;
}

export const lineLabel = (path: string, startLine: number, endLine: number) =>
  `${path}:${startLine}${endLine > startLine ? `-${endLine}` : ""}`;
