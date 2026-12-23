/**
 * Finds text that may be wrapped or spaced differently. Returns the first and last line it is on, counted from 0.
 * `ignored` characters do not have to match.
 */
export function locate(lines: string[], text: string, ignored = /\s/g): { first: number; last: number } | undefined {
  const needle = text.replace(ignored, "");
  const starts: number[] = [];
  let haystack = "";
  for (const line of lines) {
    starts.push(haystack.length);
    haystack += line.replace(ignored, "");
  }
  const at = haystack.indexOf(needle);
  if (needle === "" || at < 0) return undefined;
  const lineOf = (offset: number) => starts.findLastIndex((start) => start <= offset);
  return { first: lineOf(at), last: lineOf(at + needle.length - 1) };
}
