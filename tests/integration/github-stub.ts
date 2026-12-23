import { gzipSync } from "node:zlib";
import { randomInt } from "node:crypto";
import { pack } from "tar-stream";
import { vi } from "vitest";

export interface AiQuestion {
  isDefence: boolean;
  statements: { id: string; statement: string; excerpts: string[] }[];
  excerpts: { id: string; file: string; code: string }[];
}

export const SHA = "a".repeat(40);

/** A stand-in for GitHub's API. Tests change its fields to describe what GitHub would answer. */
export class GitHubStub {
  id = randomInt(1, 2 ** 40);
  fullName = "acme/orders";
  isPrivate = false;
  files: Record<string, string> = {
    "README.md": "# Orders\n\nRun `npm run biuld`.\n\nSee [the guide](docs/hidden.md).\n",
    "package.json": '{\n  "scripts": { "build": "tsc" }\n}\n',
  };
  /** In the commit but left out of archives, as with export-ignore. */
  onlyInTree = ["docs/hidden.md"];
  /** Answers by path fragment, before the normal ones. */
  overrides: Record<string, () => Response | Promise<Response>> = {};
  validTokens = new Set(["access-1"]);
  tokenAnswer: () => object = () => ({ access_token: "access-1", expires_in: 28_800, refresh_token: "refresh-1" });
  requests: { url: string; body?: string }[] = [];
  /** Answers requests to the AI. Without it, there is no key and the app works without AI. */
  ai?: (question: AiQuestion) => Response | object;

  install() {
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => this.answer(url, init));
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("GITHUB_APP_SLUG", "docuraccoon-test");
    vi.stubEnv("GITHUB_APP_CLIENT_ID", "client");
    vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "client-secret");
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
    return this;
  }

  private async answer(url: string, init: RequestInit = {}): Promise<Response> {
    this.requests.push({ url, body: init.body?.toString() });
    const override = Object.entries(this.overrides).find(([fragment]) => url.includes(fragment));
    if (override) return override[1]();
    if (url.endsWith("/login/oauth/access_token")) return Response.json(this.tokenAnswer());
    if (url.startsWith("https://api.groq.com/")) return this.askAi(init.body!.toString());
    if (url.includes("/applications/")) return new Response(null, { status: 204 });

    const token = new Headers(init.headers).get("authorization")?.replace("Bearer ", "") ?? "";
    if (!this.validTokens.has(token)) return Response.json({}, { status: 401 });
    const repository = { id: this.id, full_name: this.fullName, default_branch: "main", private: this.isPrivate };
    const { pathname } = new URL(url);
    if (pathname === "/user") return Response.json({ login: "octo" });
    if (pathname === "/user/installations") return Response.json({ installations: [{ id: 5 }] });
    if (pathname === "/user/installations/5/repositories") return Response.json({ repositories: [repository] });
    if (pathname === `/repositories/${this.id}`) return Response.json(repository);
    if (pathname === `/repos/${this.fullName}/commits/main`) return new Response(SHA);
    if (pathname === `/repos/${this.fullName}/git/trees/${SHA}`) return Response.json({ truncated: false, tree: this.tree() });
    if (pathname === `/repos/${this.fullName}/tarball/${SHA}`) return new Response(await tarball(this.files));
    return Response.json({}, { status: 404 });
  }

  useAi(answer: NonNullable<GitHubStub["ai"]>) {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    this.ai = answer;
  }

  get aiRequests() {
    return this.requests.filter(({ url }) => url.startsWith("https://api.groq.com/"));
  }

  private askAi(body: string): Response {
    const { messages } = JSON.parse(body);
    const result = this.ai!({ isDefence: messages[0].content.includes("defend the documentation"), ...JSON.parse(messages[1].content) });
    if (result instanceof Response) return result;
    return Response.json({ choices: [{ message: { content: JSON.stringify(result) } }], usage: { total_tokens: 1_000 } });
  }

  private tree() {
    const files = Object.entries(this.files).map(([path, content]) => ({ path, size: content.length }));
    const all = [...files, ...this.onlyInTree.map((path) => ({ path, size: 10 }))];
    return all.map((file) => ({ ...file, mode: "100644", type: "blob" }));
  }
}

export async function tarball(files: Record<string, string>): Promise<Uint8Array<ArrayBuffer>> {
  const archive = pack();
  for (const [path, content] of Object.entries(files)) archive.entry({ name: `acme-orders-aaaaaaa/${path}` }, content);
  archive.finalize();
  const chunks: Buffer[] = [];
  for await (const chunk of archive) chunks.push(chunk as Buffer);
  return new Uint8Array(gzipSync(Buffer.concat(chunks)));
}
