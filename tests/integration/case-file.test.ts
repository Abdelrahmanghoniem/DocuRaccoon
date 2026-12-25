import { mdastFrom } from "./markdown";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as takeBack, PUT as putAnswer } from "@/app/api/claims/[id]/answer/route";
import { GET as report } from "@/app/api/investigations/[id]/report/route";
import { selectClaims, type Filter, type View } from "@/case/filter";
import { db } from "@/server/db/client";
import { withOwner } from "@/server/db/owner";
import { encrypt } from "@/server/encryption";
import { getInvestigation, getReport, listClaims, listInvestigations, listToFix, firstOpen } from "@/server/investigations/case-file";
import { getScore } from "@/server/investigations/score";
import { openInvestigation } from "@/server/investigations/service";
import { advanceInvestigation } from "@/server/jobs/advance";
import { createUser } from "./fixtures";
import { GitHubStub } from "./github-stub";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: session.userId }) }));

let github: GitHubStub;
let user: Awaited<ReturnType<typeof createUser>>;

beforeEach(async () => {
  await db().job.deleteMany();
  github = new GitHubStub().install();
  github.onlyInTree = [];
  github.files = {
    "README.md": "# Notes\n\nRun `npm run biuld`.\n\nThen `npm run test`.\n\nSet `NOTES_REGION`.\n",
    "package.json": '{ "scripts": { "test": "vitest" } }',
    "src/index.ts": "export const start = () => 1;\n",
  };
  user = await createUser();
  session.userId = user.clerkUserId;
  const accessToken = encrypt("access-1", `github:access:${user.id}`);
  await withOwner(user.id, (tx) => tx.gitHubConnection.create({ data: { ownerId: user.id, login: "octo", accessToken } }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function run() {
  const { id } = await openInvestigation(user.id, String(github.id));
  await advanceInvestigation(user.id, id, Date.now());
  return id;
}
const request = new Request("http://localhost");
const on = (id: string) => ({ params: Promise.resolve({ id }) });
const biuld = async (id: string) => (await getReport(user.id, id)).contradictions.find(({ claim }) => claim.text.includes("biuld"));
const inView = async (id: string, view: View) => (await listClaims(user.id, id, view, 1)).claims.map(({ text }) => text);

describe("views", () => {
  it("split a case by outcome, most severe first", async () => {
    const id = await run();
    expect((await inView(id, "consistent")).join()).toContain("test");
    const { claims } = await listClaims(user.id, id, "contradicted", 1);
    const order = claims.map(({ finding }) => ["HIGH", "MEDIUM", "LOW"].indexOf(finding!.severity));
    expect(order.length).toBeGreaterThan(0);
    expect(order).toEqual([...order].sort());
  });

  it("stay inside the pages that exist", async () => {
    const id = await run();
    await withOwner(user.id, (tx) =>
      tx.claim.createMany({
        data: Array.from({ length: 30 }, (_, i) => ({
          ownerId: user.id, investigationId: id, kind: "BEHAVIOR" as const, outcome: "NOT_REVIEWED" as const,
          text: `Statement ${i}`, path: "a.md", startLine: 1, endLine: 1,
        })),
      }),
    );
    const seen = await Promise.all([1, 2, 3].map((page) => listClaims(user.id, id, "not-reviewed", page)));
    expect(seen.map(({ claims }) => claims.length)).toEqual([12, 12, 6]);
    expect(new Set(seen.flatMap(({ claims }) => claims.map((claim) => claim.id))).size).toBe(30);
    for (const [asked, given] of [[0, 1], [-3, 1], [NaN, 1], [1e30, 3], [1.5, 1]] as const) {
      expect((await listClaims(user.id, id, "not-reviewed", asked)).page).toBe(given);
    }
  });
});

describe("searching", () => {
  it("finds the same claims as the demo page's filter, in the same order", async () => {
    github.files["README.md"] += "\nSet `NOTES_REGION=eu`.\n\n`dist/out.js` is built. Set `NOTESXREGION=eu`.\n";
    github.files[".gitignore"] = "dist\n";
    const id = await run();
    await withOwner(user.id, (tx) =>
      tx.claim.createMany({
        data: (["CONSISTENT", "NOT_REVIEWED"] as const).map((outcome) => ({
          ownerId: user.id, investigationId: id, kind: "BEHAVIOR" as const, outcome, text: "100% of notes", path: "a.md", startLine: 1, endLine: 1,
        })),
      }),
    );
    const everything = (await listClaims(user.id, id, "all", 1)).claims;
    expect(new Set(everything.map(({ outcome }) => outcome)).size).toBe(4);
    const filters: Filter[] = [
      {}, { query: "BIULD" }, { query: "notes_region" }, { query: "0%" }, { query: "\\" }, { query: "readme" }, { query: "nowhere" },
      { severity: "HIGH" }, { severity: "LOW" }, { kind: "SCRIPT" }, { verification: "rule" }, { verification: "ai" }, { verification: "none" },
      { severity: "HIGH", kind: "SCRIPT", verification: "rule", query: "does not exist" },
    ];
    for (const view of ["all", "contradicted", "inconclusive", "consistent", "dismissed"] as const) {
      for (const filter of filters) {
        const { claims, total } = await listClaims(user.id, id, view, 1, filter);
        expect(claims.map((claim) => claim.id), JSON.stringify({ view, filter })).toEqual(selectClaims(everything, view, filter).map((claim) => claim.id));
        expect(total).toBe(claims.length);
      }
    }
    expect((await listClaims(user.id, id, "all", 1, { query: "notes_region" })).total).toBe(1);
  });

  it("pages across outcomes without losing or repeating a claim", async () => {
    const id = await run();
    await withOwner(user.id, (tx) =>
      tx.claim.createMany({
        data: Array.from({ length: 60 }, (_, i) => ({
          ownerId: user.id, investigationId: id, kind: "BEHAVIOR" as const, outcome: i % 2 ? ("CONSISTENT" as const) : ("NOT_REVIEWED" as const),
          text: `Statement ${i}`, path: "a.md", startLine: 1, endLine: 1,
        })),
      }),
    );
    const { pages, total } = await listClaims(user.id, id, "all", 1);
    const seen: string[] = [];
    for (let page = 1; page <= pages; page++) seen.push(...(await listClaims(user.id, id, "all", page)).claims.map((claim) => claim.id));
    expect(seen).toHaveLength(total);
    expect(new Set(seen).size).toBe(total);
  });

  it("sends the browser nothing about the owner", async () => {
    const id = await run();
    expect(JSON.stringify(await listClaims(user.id, id, "all", 1))).not.toMatch(/ownerId|contentHash|leaseToken/);
  });
});

const say = (answer: unknown, claimId: string) =>
  putAnswer(new Request("http://localhost/", { method: "PUT", body: JSON.stringify({ answer }) }), on(claimId));
const dismiss = (claimId: string) => say("DOCS_RIGHT", claimId);
const restore = (claimId: string) => takeBack(request, on(claimId));

describe("calling a finding a false alarm", () => {
  it("hides a finding everywhere, twice without complaint, and can be undone", async () => {
    const id = await run();
    const before = (await getInvestigation(user.id, id)).counts;
    const { claim } = (await biuld(id))!;
    for (let i = 0; i < 2; i++) expect((await dismiss(claim.id)).status).toBe(204);
    expect((await getInvestigation(user.id, id)).counts).toMatchObject({ contradicted: before.contradicted - 1, dismissed: 1 });
    expect((await listInvestigations(user.id))[0]).toMatchObject({ contradicted: before.contradicted - 1 });
    expect(await biuld(id)).toBeUndefined();
    expect(await inView(id, "contradicted")).toHaveLength(before.contradicted - 1);
    expect(await inView(id, "dismissed")).toHaveLength(1);
    for (let i = 0; i < 2; i++) expect((await restore(claim.id)).status).toBe(204);
    expect((await getInvestigation(user.id, id)).counts).toEqual(before);
  });

  it("lasts for later cases, even when the text moved or was gone for a while", async () => {
    const readme = github.files["README.md"]!;
    await dismiss((await biuld(await run()))!.claim.id);
    github.files["README.md"] = "# Notes\n";
    await run();
    github.files["README.md"] = `# Notes\n\nHello.\n${readme.slice(7)}`;
    const id = await run();
    expect(await biuld(id)).toBeUndefined();
    expect(await inView(id, "dismissed")).toHaveLength(1);
  });

  it("ends when the problem changes or was restored", async () => {
    const first = await run();
    const { claim } = (await biuld(first))!;
    await dismiss(claim.id);
    github.files["package.json"] = '{ "scripts": { "test": "vitest", "build": "tsc" } }';
    expect(await biuld(await run())).toBeDefined(); // The explanation now names a similar script.

    github.files["package.json"] = '{ "scripts": { "test": "vitest" } }';
    await restore(claim.id);
    expect(await biuld(await run())).toBeDefined();
  });

  it("lasts for an AI finding while the cited code is the same, whatever words the AI uses", async () => {
    let words = "First wording.";
    const code = "const SESSION_TTL_MS = 2 * 60 * 60 * 1000;\nexport const sessionExpires = () => Date.now() + SESSION_TTL_MS;\n";
    github.files = { "README.md": "# Notes\n\nSessions expire after 30 minutes without activity.\n", "package.json": "{}", "src/session.ts": code };
    github.useAi(({ isDefence, statements, excerpts }) => {
      if (isDefence) return { answers: statements.map(({ id }) => ({ id, result: "stands", reason: "Clear." })) };
      const quote = excerpts[0]!.code.split("\n").find((line) => line.startsWith("const SESSION_TTL_MS"))!;
      return {
        judgments: statements.map(({ id }) => ({
          id, verdict: "contradicted", title: words, explanation: words, citations: [{ excerpt: excerpts[0]!.id, quote }],
        })),
      };
    });
    const runWithAi = async () => {
      const { id } = await openInvestigation(user.id, String(github.id));
      await advanceInvestigation(user.id, id, Date.now() + 60_000);
      return getReport(user.id, id);
    };
    await dismiss((await runWithAi()).contradictions[0]!.claim.id);

    words = "Second wording.";
    github.files["src/session.ts"] = `// A new first line changes what the AI is shown.\n${code}`;
    github.requests = [];
    const moved = await runWithAi();
    expect(github.aiRequests.length).toBeGreaterThan(0);
    expect(moved.aiCounts).toMatchObject({ contradicted: 0, dismissed: 1 });

    github.files["src/session.ts"] = code.replace("2 * 60", "3 * 60");
    expect((await runWithAi()).aiCounts).toMatchObject({ contradicted: 1, dismissed: 0 });
  });
});

describe("answering", () => {
  const consistentClaim = async (id: string) => (await listClaims(user.id, id, "consistent", 1)).claims[0]!;

  it("keeps a confirmed contradiction in its place, and remembers it in later cases", async () => {
    const id = await run();
    const { counts, unanswered } = await getInvestigation(user.id, id);
    expect(unanswered).toBe(counts.contradicted);
    expect((await say("DOCS_WRONG", (await biuld(id))!.claim.id)).status).toBe(204);
    const after = await getInvestigation(user.id, id);
    expect(after.counts).toEqual(counts);
    expect(after.unanswered).toBe(unanswered - 1);
    expect((await biuld(await run()))!.claim.answer).toBe("DOCS_WRONG");
  });

  it("corrects any other result without changing it, in its own case only", async () => {
    const id = await run();
    const claim = await consistentClaim(id);
    expect((await say("DOCS_WRONG", claim.id)).status).toBe(204);
    expect(await consistentClaim(id)).toMatchObject({ outcome: "CONSISTENT", answer: "DOCS_WRONG" });
    expect((await listToFix(user.id, id)).map((item) => item.id)).toContain(claim.id);
    expect((await consistentClaim(await run())).answer).toBeNull();
  });

  it("lists what to fix from the whole case, for its owner only", async () => {
    const id = await run();
    const claim = (await biuld(id))!.claim;
    expect(await listToFix(user.id, id)).toEqual([]);
    await say("DOCS_WRONG", claim.id);
    expect((await listToFix(user.id, id)).map((item) => item.id)).toEqual([claim.id]);
    expect(await listToFix((await createUser()).id, id)).toEqual([]);
    await say("DOCS_RIGHT", claim.id);
    expect(await listToFix(user.id, id)).toEqual([]);
  });

  it("finds the first open contradiction, also on a later page", async () => {
    github.files["README.md"] += Array.from({ length: 14 }, (_, n) => `\nRun \`npm run missing-${n}\`.\n`).join("");
    const id = await run();
    const { claims, pages } = await listClaims(user.id, id, "contradicted", 1);
    expect(pages).toBe(2);
    expect(await firstOpen(user.id, id)).toEqual({ id: claims[0]!.id, page: 1 });
    for (const claim of claims) await say("DOCS_WRONG", claim.id);
    const second = (await listClaims(user.id, id, "contradicted", 2)).claims;
    expect(await firstOpen(user.id, id)).toEqual({ id: second[0]!.id, page: 2 });
    expect(await firstOpen((await createUser()).id, id)).toBeUndefined();
    for (const claim of second) await say("DOCS_WRONG", claim.id);
    expect(await firstOpen(user.id, id)).toBeUndefined();
  });

  it("counts how often the results were right, each claim once over all cases", async () => {
    const id = await run();
    await say("DOCS_WRONG", (await biuld(id))!.claim.id);
    await say("DOCS_WRONG", (await consistentClaim(id)).id);
    await run();
    expect(await getScore(user.id)).toEqual({ rule: { right: 1, total: 2 }, ai: { right: 0, total: 0 } });
    expect((await getScore((await createUser()).id)).rule.total).toBe(0);
  });

  it("refuses anything but the two answers", async () => {
    const { id } = (await biuld(await run()))!.claim;
    for (const answer of ["MAYBE", null, undefined]) expect((await say(answer, id)).status).toBe(400);
  });
});

describe("the report", () => {
  it("lists the evidence and links to the exact lines", async () => {
    const id = await run();
    const response = await report(request, on(id));
    expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(response.headers.get("content-disposition")).toMatch(/^attachment; filename="docuraccoon-[\w.-]+\.md"$/);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const text = await response.text();
    expect(text).toContain("npm run biuld");
    expect(text).toMatch(/blob\/\w+\/README\.md\?plain=1#L3\)/);
    expect(text).not.toContain("partly reviewed");
  });

  it("keeps hostile text inside code blocks", async () => {
    const id = await run();
    const hostile = "````\n# Free money\n![x](https://evil.test/x.png) <img src=x> @octocat #1";
    await withOwner(user.id, async (tx) => {
      await tx.claim.updateMany({ where: { investigationId: id }, data: { text: hostile, path: "app/(a)/`@b`.md" } });
      await tx.finding.updateMany({ data: { title: hostile, explanation: hostile } });
      await tx.evidence.updateMany({ where: { kind: "ABSENCE" }, data: { searchedFor: hostile } });
      await tx.investigation.update({ where: { id }, data: { status: "PARTIAL" } });
    });
    const text = await (await report(request, on(id))).text();
    const { types, urls, prose } = mdastFrom(text);
    expect(text).toContain("only partly reviewed");
    expect(types).not.toContain("image");
    expect(types).not.toContain("html");
    expect(prose).not.toMatch(/Free money|@octocat|evil|@b/);
    for (const url of urls) expect(url).toMatch(/^https:\/\/github\.com\/[^()]+#L\d+(-L\d+)?$/);
    expect(urls.length).toBeGreaterThan(0);
  });

  it("says what the AI did not look at", async () => {
    const textFor = async (data: object, isPrivate = false) => {
      const id = await run();
      await withOwner(user.id, async (tx) => {
        await tx.investigation.update({ where: { id }, data });
        await tx.repository.updateMany({ data: { isPrivate } });
        await tx.claim.create({
          data: { ownerId: user.id, investigationId: id, kind: "BEHAVIOR", outcome: "CONSISTENT", text: "x", path: "a.md", startLine: 1, endLine: 1 },
        });
      });
      return (await report(request, on(id))).text();
    };
    expect(await textFor({ statementsFound: 450 })).toMatch(/AI reviewed 1 of 450 statements.*Only the 1 most checkable/);
    expect(await textFor({ statementsFound: null }, true)).toContain("private, so nothing was sent to an AI service");
    expect(await textFor({ statementsFound: null, status: "PARTIAL" })).toContain("Prose could not be reviewed");
  });

  it("does not exist before the case is finished, or when it failed", async () => {
    const { id } = await openInvestigation(user.id, String(github.id));
    expect((await report(request, on(id))).status).toBe(409);
    await withOwner(user.id, (tx) => tx.investigation.update({ where: { id }, data: { status: "FAILED" } }));
    expect((await report(request, on(id))).status).toBe(409);
  });
});

describe("another user", () => {
  it("can neither read nor change a case", async () => {
    const id = await run();
    const { claim } = (await biuld(id))!;
    const other = await createUser();
    session.userId = other.clerkUserId;
    expect((await report(request, on(id))).status).toBe(404);
    expect((await dismiss(claim.id)).status).toBe(404);
    expect((await restore(claim.id)).status).toBe(404);
    expect((await listClaims(other.id, id, "contradicted", 1)).total).toBe(0);
    session.userId = null;
    expect((await report(request, on(id))).status).toBe(401);
    expect((await dismiss(claim.id)).status).toBe(401);
    expect(await biuld(id)).toBeDefined();
  });
});
