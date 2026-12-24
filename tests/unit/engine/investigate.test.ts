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
});
