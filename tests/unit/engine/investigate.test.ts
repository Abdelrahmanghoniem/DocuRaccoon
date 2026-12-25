import { describe, expect, it } from "vitest";
import { investigate } from "@/engine/investigate";
import type { Snapshot } from "@/engine/types";

function repo(files: Record<string, string>, skipped: Snapshot["skipped"] = []): Snapshot {
  const paths = [...Object.keys(files), ...skipped.map((file) => file.path)];
  return { files: Object.entries(files).map(([path, content]) => ({ path, content })), paths, links: [], submodules: [], skipped };
}

/** "OUTCOME path:line" for every claim, so one assertion covers outcome and location. */
const outcomes = (snapshot: Snapshot) =>
  investigate(snapshot).results.map(({ claim, outcome }) => `${outcome} ${claim.path}:${claim.startLine}`);

const manifest = (content: object) => JSON.stringify(content, null, 2);
const deeplyNested = `export const x = ${"(".repeat(50_000)}1${")".repeat(50_000)};`;

describe("what an absence can prove", () => {
  const readme = "Set `ORDER_LIMIT` in your environment.";

  it("reports a variable nothing uses", () => {
    expect(outcomes(repo({ "README.md": readme, "a.ts": "" }))).toEqual(["CONTRADICTED README.md:1"]);
  });

  it("is inconclusive when code was skipped", () => {
    const skipped = [{ path: "big.ts", reason: "too large" }];
    expect(outcomes(repo({ "README.md": readme }, skipped))).toEqual(["INCONCLUSIVE README.md:1"]);
  });

  it("is inconclusive when code cannot be parsed", () => {
    expect(outcomes(repo({ "README.md": readme, "a.ts": deeplyNested }))).toEqual(["INCONCLUSIVE README.md:1"]);
  });

  it("is inconclusive about paths behind a symlink or submodule", () => {
    const snapshot = { ...repo({ "README.md": "See [the guide](vendor-docs/guide.md)." }), links: ["vendor-docs"] };
    expect(outcomes(snapshot)).toEqual(["INCONCLUSIVE README.md:1"]);
  });

  it("proves nothing absent while a submodule is unread", () => {
    const files = {
      "README.md": "Run `npm run deploy`.\n\nSet `QUEUE_REGION` in your environment.\n\n`GET /api/orders/late` lists late orders.",
      "package.json": '{ "scripts": { "build": "tsc" } }',
      "src/server.js": 'const app = require("express")();\napp.get("/api/orders", list);',
    };
    const lines = [1, 3, 5].map((line) => `README.md:${line}`);
    expect(outcomes(repo(files))).toEqual(lines.map((line) => `CONTRADICTED ${line}`));
    expect(outcomes({ ...repo(files), submodules: ["services/api"] })).toEqual(lines.map((line) => `INCONCLUSIVE ${line}`));
  });

  it("counts variables that only tests use", () => {
    const files = { "README.md": readme, "tests/a.test.ts": "process.env.ORDER_LIMIT" };
    expect(outcomes(repo(files))).toEqual(["CONSISTENT README.md:1"]);
  });

  it("is inconclusive about scripts when package.json is broken, skipped or missing", () => {
    const docs = { "README.md": "Run `npm run build`." };
    const inconclusive = ["INCONCLUSIVE README.md:1"];
    expect(outcomes(repo({ ...docs, "package.json": "{ oops" }))).toEqual(inconclusive);
    expect(outcomes(repo({ ...docs, "a/package.json": "{}" }, [{ path: "package.json", reason: "too large" }]))).toEqual(inconclusive);
    expect(outcomes(repo(docs))).toEqual(inconclusive);
  });

  it("survives documents and manifests nested too deeply to parse", () => {
    const files = {
      "README.md": "Run `npm run build`.",
      "deep.md": `${"> ".repeat(5_000)}text`,
      "package.json": `{"a":${"[".repeat(50_000)}${"]".repeat(50_000)}}`,
    };
    expect(outcomes(repo(files))).toEqual(["INCONCLUSIVE README.md:1"]);
  });

  it("is inconclusive about routes when a router is mounted elsewhere", () => {
    const files = { "README.md": "`GET /users/:id`", "app.js": 'app.get("/users", list);\napp.use("/v1", other);' };
    expect(outcomes(repo(files))).toEqual(["INCONCLUSIVE README.md:1"]);
  });
});

describe("no false accusations", () => {
  const route = "export function GET() {}";
  const outcomeOf = (files: Record<string, string>) => investigate(repo(files)).results.map((result) => result.outcome);

  it("reads route folders named like sample code", () => {
    const files = { "app/api/templates/route.ts": route, "app/api/users/route.ts": route };
    expect(outcomeOf({ "README.md": "`GET /api/templates`", ...files })).toEqual(["CONSISTENT"]);
  });

  it.each([
    "app.get(PATHS.item, show);",
    "router.get(`${base}/item`, show);",
    'fastify.route({ method: "GET", url: "/api/item", handler });',
    'fastify.register(items, { prefix: "/api" });',
    "app.use(PREFIX, items);",
  ])("is inconclusive about routes next to %s", (code) => {
    const files = { "README.md": "`GET /api/item`", "server.js": `app.get("/api/users", list);\n${code}` };
    expect(outcomeOf(files)).toEqual(["INCONCLUSIVE"]);
  });

  it("still reports missing routes when the app only uses plain middleware", () => {
    const files = { "README.md": "`GET /api/item`", "server.js": 'app.use(cors(), json());\napp.get("/api/users", list);' };
    expect(outcomeOf(files)).toEqual(["CONTRADICTED"]);
  });

  it("recognizes routers with other names by their handler", () => {
    const code = 'app.get("/api/users", list);\nitems.get("/api/item", (c) => c.json({}));';
    expect(outcomeOf({ "README.md": "`GET /api/item`", "server.js": code })).toEqual(["CONSISTENT"]);
  });

  it("notices computed reads through an alias of process.env", () => {
    const files = { "README.md": "Set `ORDER_LIMIT` in your environment.", "a.ts": "const env = process.env;\nenv[name];" };
    expect(outcomeOf(files)).toEqual(["INCONCLUSIVE"]);
  });

  it("accepts any declared range of a package", () => {
    const ranges = { peerDependencies: { react: "^18 || ^19" }, devDependencies: { react: "^18.3.1" } };
    expect(outcomeOf({ "README.md": "Built with React 19.", "package.json": manifest(ranges) })).toEqual(["CONSISTENT"]);
  });

  it("knows yarn and bun also run installed binaries", () => {
    const outcome = (command: string) => outcomeOf({ "README.md": `\`${command}\``, "package.json": "{}" });
    expect(outcome("yarn run eslint")).toEqual(["INCONCLUSIVE"]);
    expect(outcome("yarn run db:migrate")).toEqual(["CONTRADICTED"]);
    expect(outcome("npm run eslint")).toEqual(["CONTRADICTED"]);
  });

  it.each(["Next.js 13 introduced the App Router.", "Unlike React 17, effects run twice.", "The fetch API requires Node 18."])(
    "does not read %s as a claim about the project",
    (text) => {
      const dependencies = { next: "^16.0.0", react: "^19.0.0" };
      expect(outcomeOf({ "README.md": text, "package.json": manifest({ engines: { node: ">=22" }, dependencies }) })).toEqual([]);
    },
  );
});

describe("evidence", () => {
  it("keeps line numbers right with Windows line endings", () => {
    const files = {
      "README.md": "# App\r\n\r\nIntro.\r\n\r\n```sh\r\nnpm run biuld\r\n```\r\n",
      "package.json": manifest({ scripts: { build: "tsc" } }).replace(/\n/g, "\r\n"),
    };
    const [result] = investigate(repo(files)).results;
    expect(result).toMatchObject({ outcome: "CONTRADICTED", claim: { startLine: 6, text: "npm run biuld" } });
    expect(result!.finding!.evidence).toContainEqual({
      kind: "EXCERPT",
      path: "package.json",
      startLine: 3,
      endLine: 3,
      excerpt: '    "build": "tsc"',
    });
  });
});

describe("script commands", () => {
  const scripts = (command: string) =>
    investigate(repo({ "README.md": `\`\`\`sh\n${command}\n\`\`\`` })).results.map(({ claim }) =>
      claim.kind === "SCRIPT" ? claim.script : claim.kind,
    );

  it.each([
    ["npm run build && npm run test:unit -- --watch", ["build", "test:unit"]],
    ["pnpm --filter web run dev", ["dev"]],
    ["npm --prefix apps/web run dev", ["dev"]],
    ["npm run -w packages/ui storybook", ["storybook"]],
    ["npm run --silent build", ["build"]],
    ["npm start # npm run ignored", ["start"]],
    ["npm install && bun run src/index.ts", []],
    ["npm run <script>", []],
  ])("%s", (command, expected) => expect(scripts(command)).toEqual(expected));

  it("stays fast on hostile input", () => {
    const started = Date.now();
    scripts(`npm ${"--a ".repeat(2_000)}`);
    scripts(`npm ${"-a -b ".repeat(40)}!`);
    investigate(repo({ "README.md": `Requires Node${" ".repeat(200_000)}x and \`${"a/".repeat(100_000)}\`` }));
    investigate(repo({ "README.md": "`a` ".repeat(10_000) }));
    expect(Date.now() - started).toBeLessThan(5_000);
  });
});

// Each of these was a false alarm on a real repository. See docs/accuracy.md.
describe("lessons from real repositories", () => {
  it("does not take a placeholder for a file, but still checks real names in capitals", () => {
    const files = {
      "CONTRIBUTING.md": "`server/providers/PROVIDER_NAME.js` is the heart of it.\n\nRead `docs/CODE_OF_CONDUCT.md`.",
      "server/providers/mail.js": "",
      "docs/a.md": "",
    };
    expect(outcomes(repo(files))).toEqual(["CONTRADICTED CONTRIBUTING.md:3"]);
  });

  it("does not check the links of a form to fill in", () => {
    const form = "| ![Before](image-link) |";
    expect(outcomes(repo({ ".github/PULL_REQUEST_TEMPLATE.md": form, ".github/ISSUE_TEMPLATE/bug.md": form }))).toEqual([]);
  });

  it("does not report a variable the docs already call unused", () => {
    expect(outcomes(repo({ "README.md": "The variable `OLD_LIMIT` in `.env` is **not referenced by any** code.", "a.ts": "" }))).toEqual([]);
  });

  it("counts a prerelease as its release", () => {
    const at = (version: string) => outcomes(repo({ "README.md": `Built with Next.js ${version}.`, "package.json": manifest({ dependencies: { next: "13.3.2-canary.13" } }) }));
    expect(at("13")).toEqual(["CONSISTENT README.md:1"]);
    expect(at("14")).toEqual(["CONTRADICTED README.md:1"]);
  });

  it("leaves the page addresses of a docs website open, but still checks the files it links to", () => {
    const files = { "site/docs/start.md": "[Download](../../download)\n\n[Setup](./setup.md)", "site/a.ts": "" };
    expect(outcomes(repo({ ...files, "download/a.ts": "", "site/docusaurus.config.js": "" }))).toEqual(["CONSISTENT site/docs/start.md:1", "CONTRADICTED site/docs/start.md:3"]);
    expect(outcomes(repo({ ...files, "site/docusaurus.config.js": "" }))[0]).toBe("INCONCLUSIVE site/docs/start.md:1");
    expect(outcomes(repo(files))[0]).toBe("CONTRADICTED site/docs/start.md:1");
  });

  it("leaves a variable open that the sample settings list too, because a package may read it", () => {
    const readme = "Set `GATEWAY_KEY` in your environment.";
    expect(outcomes(repo({ "README.md": readme, ".env.example": "GATEWAY_KEY=\n", "a.ts": "" }))).toEqual(["INCONCLUSIVE README.md:1"]);
  });

  it("does not miss a variable that the docs teach readers to add to their own code", () => {
    const lesson = "Put this in `.env`:\n\n```env\nMY_API_TOKEN=123\nOLD_LIMIT=5\n```\n\n```ts\nexport const token = process.env.MY_API_TOKEN;\n```";
    expect(outcomes(repo({ "README.md": lesson, "a.ts": "" }))).toEqual(["CONTRADICTED README.md:5"]);
  });

  it("does not miss a file that the reader is asked to put somewhere", () => {
    expect(outcomes(repo({ "README.md": "Place the export at `./worker/events.csv` first.", "worker/a.ts": "" }))).toEqual([]);
  });

  it("does not check blanks to fill in or shortened paths", () => {
    expect(outcomes(repo({ "docs/policy.md": "- [Advisories]([SECURITY_URL])\n- `../.../connect.tsx`" }))).toEqual([]);
  });

  it("does not miss files that a chapter tells the reader to create", () => {
    const files = { "docs/sockets.md": "## Create the server\n\n`apps/ws/index.ts`:\n\n## Layout\n\n`apps/ws/main.ts` starts it.", "apps/web/a.ts": "" };
    expect(outcomes(repo(files))).toEqual(["CONTRADICTED docs/sockets.md:7"]);
  });

  it.each(["Tests need the pinned version. On Node 22, they stop at once.", "It needs an app. The Acme community node 1.0.2 cannot register."])(
    "does not take %s for a requirement",
    (text) => {
      expect(outcomes(repo({ "README.md": text, "package.json": manifest({ engines: { node: ">=26" } }) }))).toEqual([]);
    },
  );

  it("does not call an address right because a parameter or a wildcard could serve it", () => {
    const route = "export function GET() {}";
    const at = (address: string) => outcomes(repo({ "README.md": `\`GET ${address}\``, "app/api/charts/[id]/route.ts": route, "app/api/auth/[...all]/route.ts": route }))[0]!.split(" ")[0];
    expect(["/api/charts/fields", "/api/auth/anything"].map(at)).toEqual(["INCONCLUSIVE", "INCONCLUSIVE"]);
    expect(["/api/charts/:chartId", "/api/charts/{id}", "/api/charts/42", "/api/auth/*"].map(at)).toEqual(Array(4).fill("CONSISTENT"));
  });
});

describe("documents that are not about the project as it is now", () => {
  const wrong = "Run `npm run deploy`.\n\nSee `src/old/thing.ts`.";
  const files = { "package.json": '{ "scripts": { "build": "tsc" } }', "src/index.ts": "" };

  it("does not check work logs and journals", () => {
    const journal = `# 2026-01-02\n\n${wrong}\n\n# 2026-01-09\n\nMore.\n\n# 2026-02-01\n\nMore.`;
    expect(outcomes(repo({ ...files, "PLAYBACK-FINDINGS.md": wrong, "BENCHMARKS.md": wrong, "docs/week.md": journal }))).toEqual([]);
  });

  it("does not check instructions for an AI tool", () => {
    expect(outcomes(repo({ ...files, "skills/pdf/SKILL.md": wrong, "skills/pdf/README.md": wrong }))).toEqual([]);
  });

  it("still checks the documents beside them", () => {
    expect(outcomes(repo({ ...files, "docs/setup.md": wrong }))).toEqual(["CONTRADICTED docs/setup.md:1", "CONTRADICTED docs/setup.md:3"]);
  });

  it("accuses no page of a website, except of a broken link", () => {
    const site = { ...files, "site/docusaurus.config.js": "", "site/docs/a.md": `${wrong}\n\n[Next](./gone.md)`, "content/b.mdx": wrong };
    expect(outcomes(repo(site))).toEqual([
      "INCONCLUSIVE site/docs/a.md:1",
      "INCONCLUSIVE site/docs/a.md:3",
      "CONTRADICTED site/docs/a.md:5",
      "INCONCLUSIVE content/b.mdx:1",
      "INCONCLUSIVE content/b.mdx:3",
    ]);
  });

  it("still checks the README of a website's own repository", () => {
    expect(outcomes(repo({ ...files, "astro.config.mjs": "", "README.md": wrong }))).toEqual(["CONTRADICTED README.md:1", "CONTRADICTED README.md:3"]);
  });

  it("does not look here for a file that a link names elsewhere", () => {
    expect(outcomes(repo({ ...files, "README.md": "See [`src/old/thing.ts`](https://github.com/a/b/blob/v1/src/old/thing.ts)." }))).toEqual([]);
  });

  it("leaves the Node.js version of one tool open", () => {
    const node = { "package.json": '{ "engines": { "node": ">=24" } }' };
    const needs = "Requires Node.js 18.";
    expect(outcomes(repo({ ...node, "README.md": needs, "src/scripts/replay/README.md": needs }))).toEqual([
      "CONTRADICTED README.md:1",
      "INCONCLUSIVE src/scripts/replay/README.md:1",
    ]);
  });
});

describe("paths that belong somewhere else", () => {
  const files = { "package.json": '{ "repository": "github:me/mine" }', "src/index.ts": "", "docs/guide.md": "" };

  it("reads a path in running text from any folder above the document, but a link only from its own", () => {
    const text = "See `../../docs/guide.md` and [the guide](../../docs/guide.md).";
    expect(outcomes(repo({ ...files, "apps/web/docs/rules/a.md": text }))).toEqual([
      "CONSISTENT apps/web/docs/rules/a.md:1",
      "CONTRADICTED apps/web/docs/rules/a.md:1",
    ]);
  });

  it("does not accuse a line that names another repository", () => {
    const readme = [
      "The parser is `src/parser.ts` of [other](https://github.com/them/other).",
      "Hosts are in the infra repo's `docs/hosts.md`.",
      "Pi: `docs/mcp.md` in `them/pi`",
      "Ours is [here](https://github.com/me/mine), see `src/gone.ts`.",
    ].join("\n\n");
    expect(outcomes(repo({ ...files, "README.md": readme }))).toEqual([
      "INCONCLUSIVE README.md:1",
      "INCONCLUSIVE README.md:3",
      "INCONCLUSIVE README.md:5",
      "CONTRADICTED README.md:7",
    ]);
  });

  it("doubts a folder of which nothing exists, unless the paths are links", () => {
    const three = "`src/a.ts`, `src/b.ts` and `src/c.ts`";
    expect(outcomes(repo({ ...files, "README.md": three })).every((line) => line.startsWith("INCONCLUSIVE"))).toBe(true);
    expect(outcomes(repo({ ...files, "README.md": `${three}, \`src/index.ts\`` })).filter((line) => line.startsWith("CONTRADICTED"))).toHaveLength(3);
    expect(outcomes(repo({ ...files, "README.md": "[a](src/a.ts) [b](src/b.ts) [c](src/c.ts)" })).every((line) => line.startsWith("CONTRADICTED"))).toBe(true);
  });

  it("follows the .gitignore of an inner folder", () => {
    const readme = "Edit `apps/web/local.env.json`.";
    expect(outcomes(repo({ ...files, "apps/web/.gitignore": "/local.env.json", "README.md": readme }))).toEqual(["INCONCLUSIVE README.md:1"]);
    expect(outcomes(repo({ ...files, "apps/web/a.ts": "", "README.md": readme }))).toEqual(["CONTRADICTED README.md:1"]);
  });

  it("accepts a Node.js version that any package declares", () => {
    const packages = { "package.json": '{ "engines": { "node": ">=22 <23" } }', "cli/package.json": '{ "engines": { "node": ">=20.3.0" } }' };
    expect(outcomes(repo({ ...packages, "README.md": "Requires Node.js 20.3+." }))).toEqual(["CONSISTENT README.md:1"]);
    expect(outcomes(repo({ ...packages, "README.md": "Requires Node.js 18." }))).toEqual(["CONTRADICTED README.md:1"]);
  });

  it("does not check plans, research, credits and folders of one version", () => {
    const wrong = "See `src/gone.ts`.";
    const names = ["docs/dsml-recovery-plan.md", "docs/api-research.md", "docs/10-migration-map.md", "THIRD_PARTY_NOTICES.md", "docs/3.0/design.md", "experiments/a/README.md"];
    expect(outcomes(repo({ ...files, ...Object.fromEntries(names.map((name) => [name, wrong])) }))).toEqual([]);
    expect(outcomes(repo({ ...files, "docs/code.md": wrong }))).toEqual(["CONTRADICTED docs/code.md:1"]);
  });
});
