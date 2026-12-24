/** One more backtick than any run inside, so the text cannot end its own block. */
const ticksFor = (text: string, least: number) =>
  "`".repeat(Math.max(least, ...(text.match(/`+/g) ?? []).map((run) => run.length + 1)));

// Text from a repository or the AI only appears as code, so it cannot add links, images, mentions or HTML.
export const block = (text: string) => {
  const fence = ticksFor(text, 3);
  return `${fence}text\n${text}\n${fence}`;
};
export const inline = (text: string) => {
  const ticks = ticksFor(text, 1);
  return `${ticks} ${text.replace(/\s+/g, " ")} ${ticks}`;
};
