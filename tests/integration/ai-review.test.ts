import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db/client";
import { withOwner } from "@/server/db/owner";
import { encrypt } from "@/server/encryption";
import { reserve, settle } from "@/server/ai/usage";
import { getReport, listClaims } from "@/server/investigations/case-file";
import { setAnswer } from "@/server/investigations/answer";
import { runJob } from "@/server/investigations/run";
import { saveRuleResults } from "@/server/investigations/save";
import { openInvestigation } from "@/server/investigations/service";
import { advanceInvestigation } from "@/server/jobs/advance";
import { claimJob } from "@/server/jobs/queue";
import { createUser } from "./fixtures";
import { GitHubStub, type AiQuestion } from "./github-stub";

let github: GitHubStub;
let userId: string;

beforeEach(async () => {
  await db().aiDailyUsage.deleteMany();
  await db().job.deleteMany();
  github = new GitHubStub().install();
  github.onlyInTree = [];
  github.files = {
    "README.md": "# Notes\n\nSessions expire after 30 minutes without activity.\n\nPasswords are always hashed before they are stored.\n",
    "package.json": "{}",
    "src/session.ts": "const SESSION_TTL_MS = 2 * 60 * 60 * 1000;\nexport const sessionExpires = () => Date.now() + SESSION_TTL_MS;\n",
    "src/password.ts": "export const storePassword = (user, password) => save(user, hash(password));\n",
  };
  userId = (await createUser()).id;
  const accessToken = encrypt("access-1", `github:access:${userId}`);
  await withOwner(userId, (tx) => tx.gitHubConnection.create({ data: { ownerId: userId, login: "octo", accessToken } }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function run(aiDeadline = Date.now() + 60_000) {
  const { id } = await openInvestigation(userId, String(github.id));
  await advanceInvestigation(userId, id, aiDeadline);
  return getReport(userId, id);
}

const TTL = "const SESSION_TTL_MS = 2 * 60 * 60 * 1000;";
const HASH = "save(user, hash(password))";

/** Says that sessions contradict the docs and passwords match them. */
function judge({ isDefence, statements, excerpts }: AiQuestion, quote = TTL) {
  if (isDefence) return { answers: statements.map(({ id }) => ({ id, result: "stands", reason: "Clear." })) };
  return {
    judgments: statements.map(({ id, statement }) => {
      const isSession = statement.startsWith("Sessions");
      const excerpt = excerpts.find(({ file }) => file === (isSession ? "src/session.ts" : "src/password.ts"))!.id;
      return {
        id,
        verdict: isSession ? "contradicted" : "consistent",
        title: isSession ? "Session length differs" : "",
        explanation: isSession ? "The docs say 30 minutes, the code uses two hours." : "",
        citations: [{ excerpt, quote: isSession ? quote : HASH }],
      };
    }),
  };
}

describe("a public repository", () => {
  it("gets a likely contradiction with a checked citation", async () => {
    github.useAi(judge);
    const result = await run();
    expect(result).toMatchObject({ status: "SUCCEEDED", aiModel: "openai/gpt-oss-120b", statementsFound: 2 });
    expect(result.aiCounts).toEqual({ contradicted: 1, consistent: 1, inconclusive: 0, "not-reviewed": 0, dismissed: 0 });
    expect(result.contradictions).toMatchObject([
      {
        claim: { kind: "BEHAVIOR", path: "README.md", startLine: 3 },
        finding: { verdict: "LIKELY", evidence: [{ path: "src/session.ts", startLine: 1, endLine: 1, excerpt: TTL }] },
      },
    ]);
    expect(github.aiRequests).toHaveLength(2);
  });

  it("rejects an invented quote", async () => {
    github.useAi((question) => judge(question, "const SESSION_TTL_MS = 10 * 1000;"));
    const result = await run();
    expect(result.contradictions).toEqual([]);
    expect(result.aiCounts).toMatchObject({ inconclusive: 1, consistent: 1 });
    expect(github.aiRequests).toHaveLength(1);
  });

  it("drops a contradiction that the second look refutes", async () => {
    github.useAi((question) =>
      question.isDefence ? { answers: [{ id: "S1", result: "refuted", reason: "Another kind of session." }] } : judge(question),
    );
    expect((await run()).aiCounts).toMatchObject({ contradicted: 0, inconclusive: 1 });
  });

  it("does not report a contradiction without a second look, and asks again next time", async () => {
    github.useAi((question) => (question.isDefence ? new Response(null, { status: 503 }) : judge(question)));
    const result = await run();
    expect(result.status).toBe("PARTIAL");
    expect(result.aiCounts).toMatchObject({ contradicted: 0, consistent: 1, "not-reviewed": 1 });
    github.useAi(judge);
    expect((await run()).aiCounts).toMatchObject({ contradicted: 1, consistent: 1, "not-reviewed": 0 });
  });

  it("asks nothing again for unchanged content, even if it moved", async () => {
    github.useAi(judge);
    await run();
    github.requests = [];
    github.files["README.md"] = `# Notes\n\nHello.\n${github.files["README.md"]!.slice(7)}`;
    const result = await run();
    expect(github.aiRequests).toEqual([]);
    expect(result.contradictions[0]).toMatchObject({ claim: { startLine: 6 }, finding: { verdict: "LIKELY" } });
  });

  it("sends no secrets", async () => {
    const body = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASC";
    github.files["src/session.ts"] += `const apiSecret = "correct-horse-battery";\nconst key = \`-----BEGIN PRIVATE KEY-----\n${body}\n-----END PRIVATE KEY-----\`;\n`;
    github.files["README.md"] += "\nSessions are always signed with ghp_abcdefghijklmnopqrstuvwxyz before they are sent.\n";
    github.useAi(judge);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await run();
    const sent = JSON.stringify(github.aiRequests);
    expect(sent).toContain("SESSION_TTL_MS");
    expect(sent).not.toMatch(/correct-horse|MIIEvQ|ghp_abc/);
  });
});

describe("requests", () => {
  /** Six statements make two batches. */
  const addStatements = () => {
    for (const n of [1, 2, 3, 4]) github.files["README.md"] += `\nPasswords of group ${n} are always hashed before they are stored.\n`;
  };

  it("stay small when a line is huge", async () => {
    github.files["src/session.ts"] += `const sessionData = "${"session expires minutes ".repeat(5_000)}";\n`;
    github.useAi(judge);
    expect((await run()).status).toBe("SUCCEEDED");
    expect(Math.max(...github.aiRequests.map(({ body }) => body!.length))).toBeLessThan(15_000);
  });

  it("go on after a batch the service cannot take", async () => {
    addStatements();
    let calls = 0;
    github.useAi((question) => (calls++ === 0 ? new Response(null, { status: 413 }) : judge(question)));
    const { status, aiCounts } = await run();
    expect(status).toBe("PARTIAL");
    expect(aiCounts["not-reviewed"]).toBe(4);
    expect(aiCounts.contradicted + aiCounts.consistent).toBe(2);
  });

  it("ask for strictly shaped answers", async () => {
    github.useAi(judge);
    await run();
    for (const { body } of github.aiRequests) {
      const { json_schema } = JSON.parse(body!).response_format;
      expect(json_schema.strict).toBe(true);
      // Groq rejects a strict schema unless every object is closed and requires all its properties.
      const visit = (node: Record<string, unknown>) => {
        if (node.type === "object") {
          expect(node.additionalProperties).toBe(false);
          expect(node.required).toEqual(Object.keys(node.properties as object));
        }
        for (const child of Object.values(node)) if (child && typeof child === "object") visit(child as Record<string, unknown>);
      };
      visit(json_schema.schema);
    }
  });
});

describe("while the AI works", () => {
  const withWrongScript = () => {
    github.files["README.md"] += "\nRun `npm run missing`.\n";
    github.files["package.json"] = '{ "scripts": { "build": "tsc" } }';
  };

  it("the results of the rules are there already, and answers given meanwhile stay", async () => {
    withWrongScript();
    const { id } = await openInvestigation(userId, String(github.id));
    let during: Promise<Awaited<ReturnType<typeof getReport>>> | undefined;
    github.useAi((question) => {
      during ??= getReport(userId, id).then(async (report) => {
        await setAnswer(userId, report.contradictions[0]!.claim.id, "DOCS_WRONG");
        return report;
      });
      return judge(question);
    });
    const realFetch = globalThis.fetch;
    // The AI answers only after somebody has read the case.
    vi.stubGlobal("fetch", async (...request: Parameters<typeof fetch>) => {
      const response = await realFetch(...request);
      await during;
      return response;
    });
    await advanceInvestigation(userId, id, Date.now() + 60_000);
    expect(await during).toMatchObject({ status: "RUNNING", hasResults: true, counts: { contradicted: 1 }, aiCounts: { contradicted: 0 } });
    const after = await getReport(userId, id);
    expect(after).toMatchObject({ status: "SUCCEEDED", counts: { contradicted: 1 }, aiCounts: { contradicted: 1 } });
    expect(after.contradictions.find(({ claim }) => claim.kind === "SCRIPT")!.claim.answer).toBe("DOCS_WRONG");
  });

  const addStatements = () => {
    for (const n of [1, 2, 3, 4]) github.files["README.md"] += `\nPasswords of group ${n} are always hashed before they are stored.\n`;
  };

  it("each finished batch can be read before the next one is asked for", async () => {
    addStatements();
    const { id } = await openInvestigation(userId, String(github.id));
    const seen: Promise<Awaited<ReturnType<typeof getReport>>>[] = [];
    github.useAi((question) => {
      seen.push(getReport(userId, id));
      return judge(question);
    });
    const realFetch = globalThis.fetch;
    vi.stubGlobal("fetch", async (...request: Parameters<typeof fetch>) => {
      const response = await realFetch(...request);
      await Promise.all(seen);
      return response;
    });
    await advanceInvestigation(userId, id, Date.now() + 60_000);
    const reports = await Promise.all(seen);
    expect(reports[0]!.aiCounts).toMatchObject({ contradicted: 0, consistent: 0 });
    expect(reports[1]).toMatchObject({ status: "RUNNING", statementsFound: 6, aiCounts: { contradicted: 0, consistent: 4 } });
    // The accusation waits for its defence, the rest of its batch does not.
    expect(reports[2]!.aiCounts).toMatchObject({ contradicted: 0, consistent: 5 });
    expect(await getReport(userId, id)).toMatchObject({ status: "SUCCEEDED", aiCounts: { contradicted: 1, consistent: 5, "not-reviewed": 0 } });
  });

  it("a worker that is replaced halfway leaves nothing twice and no answer lost", async () => {
    addStatements();
    const { id } = await openInvestigation(userId, String(github.id));
    let calls = 0;
    let takeover: Promise<void> | undefined;
    github.useAi((question) => {
      if (++calls === 3) {
        takeover = (async () => {
          const { claims } = await listClaims(userId, id, "consistent", 1);
          await setAnswer(userId, claims[0]!.id, "DOCS_WRONG");
          await db().job.updateMany({ data: { availableAt: new Date(0) } });
          await advanceInvestigation(userId, id, Date.now() + 60_000);
        })();
      }
      return judge(question);
    });
    const realFetch = globalThis.fetch;
    let isHeld = false;
    vi.stubGlobal("fetch", async (...request: Parameters<typeof fetch>) => {
      const response = await realFetch(...request);
      if (takeover && !isHeld) {
        isHeld = true;
        await takeover;
      }
      return response;
    });
    await advanceInvestigation(userId, id, Date.now() + 60_000);
    const after = await getReport(userId, id);
    expect(after).toMatchObject({ status: "SUCCEEDED", aiModel: "openai/gpt-oss-120b", aiCounts: { contradicted: 1, consistent: 5, "not-reviewed": 0 } });
    const { claims } = await listClaims(userId, id, "consistent", 1);
    expect(claims.filter(({ answer }) => answer === "DOCS_WRONG")).toHaveLength(1);
  });

  it("a second attempt adds nothing twice, and a failure keeps what the rules found", async () => {
    withWrongScript();
    const { id } = await openInvestigation(userId, String(github.id));
    const { results, coverage } = { results: [], coverage: { docsRead: 1, filesRead: 3, filesSkipped: 0 } };
    const first = (await claimJob({ ownerId: userId, investigationId: id }))!;
    expect(await saveRuleResults(first, { results, coverage })).toBe(true);
    await db().job.updateMany({ data: { availableAt: new Date(0) } });
    const second = (await claimJob({ ownerId: userId, investigationId: id }))!;
    expect(await saveRuleResults(first, { results, coverage })).toBe(false);
    github.overrides["/repositories/"] = () => new Response(null, { status: 404 });
    await runJob(second, Date.now());
    expect(await getReport(userId, id)).toMatchObject({ status: "PARTIAL", hasResults: true, failureReason: null, counts: { contradicted: 0 } });
  });
});

describe("a private repository", () => {
  it("is never sent to the AI", async () => {
    github.useAi(judge);
    github.isPrivate = true;
    const result = await run();
    expect(github.aiRequests).toEqual([]);
    expect(result).toMatchObject({ status: "SUCCEEDED", statementsFound: null, aiModel: null });
  });

  it("is not sent when it was made private after the case was opened", async () => {
    github.useAi(judge);
    const { id } = await openInvestigation(userId, String(github.id));
    github.isPrivate = true;
    await advanceInvestigation(userId, id, Date.now() + 60_000);
    expect(github.aiRequests).toEqual([]);
  });
});

describe("without an answer", () => {
  const expectPartial = async (deadline?: number) => {
    github.files["README.md"] += "\nRun `npm run missing`.\n";
    github.files["package.json"] = '{ "scripts": { "build": "tsc" } }';
    const result = await run(deadline);
    expect(result).toMatchObject({ status: "PARTIAL", aiModel: null, counts: { contradicted: 1 } });
    expect(result.aiCounts).toEqual({ contradicted: 0, inconclusive: 0, consistent: 0, "not-reviewed": 2, dismissed: 0 });
  };

  it("keeps the results of the rules when there is no key", () => expectPartial());

  it.each([
    ["is down", () => new Response(null, { status: 503 })],
    ["rejects the key", () => new Response(null, { status: 401 })],
    ["answers in another shape", () => ({ verdicts: [] })],
    ["is out of quota for hours", () => new Response(null, { status: 429, headers: { "retry-after": "7200" } })],
  ])("keeps them when the service %s", async (_, answer) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    github.useAi(answer);
    await expectPartial();
    expect(github.aiRequests).toHaveLength(1);
  });

  it("keeps them when the time is up", async () => {
    github.useAi(judge);
    await expectPartial(Date.now() - 1);
    expect(github.aiRequests).toEqual([]);
  });

  it("keeps them when the daily limit is reached", async () => {
    github.useAi(judge);
    await db().aiDailyUsage.create({ data: { day: new Date(new Date().toISOString().slice(0, 10)), scope: "app", requests: 90, tokens: 0 } });
    await expectPartial();
    expect(github.aiRequests).toEqual([]);
  });

  it("waits when asked to wait briefly", async () => {
    let calls = 0;
    github.useAi((question) => (calls++ === 0 ? new Response(null, { status: 429, headers: { "retry-after": "0.2" } }) : judge(question)));
    expect((await run()).status).toBe("SUCCEEDED");
  });
});

describe("daily limits", () => {
  const usage = () => db().aiDailyUsage.findMany({ orderBy: { scope: "asc" } });

  it("hold when requests arrive together", async () => {
    const granted = await Promise.all(Array.from({ length: 30 }, () => reserve(userId, 1_000)));
    expect(granted.filter(Boolean)).toHaveLength(20);
    // Refused requests must not count against everyone else.
    expect((await usage()).map(({ requests }) => requests)).toEqual([20, 20]);
  });

  it("count what was really used", async () => {
    await settle((await reserve(userId, 5_000))!, 1_200);
    await settle((await reserve(userId, 5_000))!, null);
    expect(await usage()).toMatchObject([{ requests: 1, tokens: 1_200 }, { requests: 1, tokens: 1_200 }]);
  });
});
