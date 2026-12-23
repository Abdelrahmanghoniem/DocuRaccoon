const RUNNERS = new Set(["npm", "pnpm", "yarn", "bun"]);
const TAKES_VALUE = new Set(["-w", "--workspace", "--prefix", "--filter", "-F", "-C", "--dir", "--cwd"]);
const SCRIPT_NAME = /^[A-Za-z0-9][\w:.-]*$/;

export interface ScriptRun {
  script: string;
  /** Yarn and Bun fall back to installed binaries when no script has the name. */
  mayBeBinary: boolean;
}

/** Scripts a shell line runs. Reads word by word, so hostile input cannot cause regex backtracking. */
export function scriptsRunBy(line: string): ScriptRun[] {
  const command = line.replace(/(^|\s)#.*$/, "");
  return command.split(/[;&|()]+/).flatMap((part) => {
    const words = part.split(/\s+/).filter(Boolean);
    const runner = words.findIndex((word) => RUNNERS.has(word));
    if (runner < 0) return [];

    const mayBeBinary = words[runner] === "yarn" || words[runner] === "bun";
    const rest = words.slice(runner + 1);
    const next = (): string | undefined => {
      let word = rest.shift();
      while (word?.startsWith("-")) {
        if (TAKES_VALUE.has(word)) rest.shift();
        word = rest.shift();
      }
      return word;
    };
    const subcommand = next();
    if (subcommand === "start" || subcommand === "test") return words[runner] === "bun" ? [] : [{ script: subcommand, mayBeBinary: false }];
    if (subcommand !== "run" && subcommand !== "run-script") return [];
    const script = next()?.replace(/[.,]$/, "");
    // `bun run file.ts` runs a file, not a script.
    return script && SCRIPT_NAME.test(script) && !/\.[cm]?[jt]sx?$/.test(script) ? [{ script, mayBeBinary }] : [];
  });
}
