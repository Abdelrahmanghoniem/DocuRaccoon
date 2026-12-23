import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as advance } from "@/app/api/investigations/[id]/advance/route";
import { POST as open } from "@/app/api/investigations/route";
import { GET as sweep } from "@/app/api/cron/sweep/route";
import { db } from "@/server/db/client";
import { withOwner } from "@/server/db/owner";
import { encrypt } from "@/server/encryption";
import { runJob } from "@/server/investigations/run";
import { getInvestigation } from "@/server/investigations/service";
import { claimJob } from "@/server/jobs/queue";
import { deleteRepository } from "@/server/repositories/service";
import { createUser } from "./fixtures";
import { GitHubStub, SHA, tarball } from "./github-stub";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: session.userId }) }));
// Work scheduled with after() is dropped, as if the server stopped right after answering.
vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: () => undefined }));

let github: GitHubStub;
let user: Awaited<ReturnType<typeof createUser>>;

async function connectedUser() {
  const created = await createUser();
  const accessToken = encrypt("access-1", `github:access:${created.id}`);
  await withOwner(created.id, (tx) => tx.gitHubConnection.create({ data: { ownerId: created.id, login: "octo", accessToken } }));
  return created;
}

beforeEach(async () => {
  await db().job.deleteMany();
  github = new GitHubStub().install();
  user = await connectedUser();
  session.userId = user.clerkUserId;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const post = (body: unknown) => open(new Request("http://localhost/api/investigations", { method: "POST", body: JSON.stringify(body) }));
const openCase = async (): Promise<string> => (await (await post({ githubId: String(github.id) })).json()).id;
const advanceCase = async (id: string) => {
  const response = await advance(new Request("http://localhost", { method: "POST" }), { params: Promise.resolve({ id }) });
  return { status: response.status, body: await response.json() };
};
const makeAvailable = () => db().job.updateMany({ data: { availableAt: new Date(0) } });
const job = (investigationId: string) => db().job.findFirst({ where: { investigationId } });

describe("a full run", () => {
  it("finds the contradiction, pins the commit and cleans up its job", async () => {
    const id = await openCase();
    expect(await advanceCase(id)).toEqual({ status: 200, body: { status: "SUCCEEDED" } });
    const result = await getInvestigation(user.id, id);
    expect(result).toMatchObject({ commitSha: SHA, docsRead: 1, filesRead: 2, filesSkipped: 1 });
    // docs/hidden.md is missing from the archive but exists in the commit, so only the script is wrong.
    expect(result.contradictions).toMatchObject([
      {
        claim: { kind: "SCRIPT", path: "README.md", startLine: 3 },
        finding: { verdict: "VERIFIED", evidence: expect.arrayContaining([expect.objectContaining({ path: "package.json", startLine: 2 })]) },
      },
    ]);
    expect(await job(id)).toBeNull();
  });

  it("never stores a secret from a cited line", async () => {
    const secret = "sk_live_" + "9f8e7d6c5b4a";
    github.files["README.md"] = `Run \`npm run biuld\` with ${secret}.`;
    github.files["package.json"] = `{ "scripts": { "build": "TOKEN=${secret} tsc" } }`;
    const id = await openCase();
    await advanceCase(id);
    const stored = JSON.stringify(await getInvestigation(user.id, id));
    expect(stored).toContain("[redacted]");
    expect(stored).not.toContain(secret);
  });

  it("notices that a repository was renamed or made private", async () => {
    const id = await openCase();
    github.fullName = "acme/renamed";
    github.isPrivate = true;
    await advanceCase(id);
    const [repository] = await withOwner(user.id, (tx) => tx.repository.findMany());
    expect(repository).toMatchObject({ fullName: "acme/renamed", isPrivate: true });
  });
});

describe("opening a case", () => {
  it("rejects anything but a repository id, and repositories GitHub does not show this user", async () => {
    expect((await post({ githubId: "1/../../user" })).status).toBe(400);
    expect((await post(null)).status).toBe(400);
    expect((await post({ githubId: "999" })).status).toBe(404);
  });

  it("returns the same case for simultaneous clicks", async () => {
    const ids = await Promise.all([openCase(), openCase(), openCase()]);
    expect(new Set(ids).size).toBe(1);
    expect(await db().job.count()).toBe(1);
  });

  it("opens a new case after the previous one ended", async () => {
    const first = await openCase();
    await advanceCase(first);
    expect(await openCase()).not.toBe(first);
  });

  it("explains an empty repository", async () => {
    github.overrides["/commits/"] = () => Response.json({}, { status: 409 });
    const response = await post({ githubId: String(github.id) });
    expect((await response.json()).error.code).toBe("REPOSITORY_EMPTY");
  });

  it("limits cases per day", async () => {
    const id = await openCase();
    await advanceCase(id);
    await withOwner(user.id, async (tx) => {
      const { repositoryId } = await tx.investigation.findFirstOrThrow();
      const past = { ownerId: user.id, repositoryId, commitSha: SHA, engineVersion: "1", status: "SUCCEEDED" as const };
      await tx.investigation.createMany({ data: Array.from({ length: 29 }, () => past) });
    });
    expect((await post({ githubId: String(github.id) })).status).toBe(429);
  });

  it("requires a session and a connection", async () => {
    session.userId = (await createUser()).clerkUserId;
    expect((await post({ githubId: String(github.id) })).status).toBe(409);
    session.userId = null;
    expect((await post({ githubId: String(github.id) })).status).toBe(401);
    expect((await advanceCase("x")).status).toBe(401);
  });
});

describe("another user", () => {
  it("can neither see nor run someone's case", async () => {
    const id = await openCase();
    session.userId = (await connectedUser()).clerkUserId;
    expect((await advanceCase(id)).status).toBe(404);
    expect((await job(id))?.attempts).toBe(0);
    await expect(getInvestigation((await createUser()).id, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("interruptions", () => {
  it("resumes after a worker is killed, and only once its lease ends", async () => {
    const id = await openCase();
    await claimJob(); // This worker dies without a word.
    expect((await advanceCase(id)).body.status).toBe("QUEUED");
    await makeAvailable();
    expect((await advanceCase(id)).body.status).toBe("SUCCEEDED");
  });

  it("gives up when every attempt was killed, and frees the repository", async () => {
    const id = await openCase();
    for (let i = 0; i < 3; i++) {
      await claimJob();
      await makeAvailable();
    }
    expect((await advanceCase(id)).body.status).toBe("FAILED");
    expect(await job(id)).toBeNull();
    expect(await openCase()).not.toBe(id);
  });

  it("stores one result when a slow worker finishes after losing its lease", async () => {
    const id = await openCase();
    const slow = (await claimJob())!;
    await makeAvailable();
    const fast = (await claimJob())!;
    await runJob(fast, Date.now());
    await runJob(slow, Date.now());
    const { counts, status } = await getInvestigation(user.id, id);
    expect({ status, contradicted: counts.contradicted }).toEqual({ status: "SUCCEEDED", contradicted: 1 });
  });

  it("lets only one of many workers take a job", async () => {
    await openCase();
    const claims = await Promise.all(Array.from({ length: 5 }, () => claimJob()));
    expect(claims.filter(Boolean)).toHaveLength(1);
  });

  it("retries when GitHub is down, then fails with a clear reason", async () => {
    const id = await openCase();
    github.overrides["/git/trees/"] = () => new Response(null, { status: 502 });
    for (const expected of ["RUNNING", "RUNNING", "FAILED"]) {
      expect((await advanceCase(id)).body.status).toBe(expected);
      await makeAvailable();
    }
    expect((await getInvestigation(user.id, id)).failureReason).toMatch(/GitHub did not answer/);
  });

  it("fails at once when access was withdrawn or the file list is incomplete", async () => {
    const withdrawn = await openCase();
    github.overrides["/repositories/"] = () => new Response(null, { status: 404 });
    expect((await advanceCase(withdrawn)).body.status).toBe("FAILED");
    github.overrides = { "/git/trees/": () => Response.json({ truncated: true, tree: [] }) };
    const huge = await openCase();
    expect((await advanceCase(huge)).body.status).toBe("FAILED");
    expect((await getInvestigation(user.id, huge)).failureReason).toMatch(/too large/);
  });

  it("stops quietly when the repository is deleted during a run", async () => {
    const id = await openCase();
    github.overrides["/tarball/"] = async () => {
      const [repository] = await withOwner(user.id, (tx) => tx.repository.findMany());
      await deleteRepository(user.id, repository!.id);
      return new Response(await tarball(github.files));
    };
    const log = vi.spyOn(console, "error");
    expect((await advanceCase(id)).status).toBe(404);
    expect(await db().job.count()).toBe(0);
    expect(log).not.toHaveBeenCalled();
  });
});

describe("the daily sweep", () => {
  const call = (authorization?: string) =>
    sweep(new Request("http://localhost/api/cron/sweep", { headers: authorization ? { authorization } : {} }));

  it("needs the secret, and is closed when none is set", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "right");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
  });

  it("finishes abandoned work of every user", async () => {
    const first = await openCase();
    const other = await connectedUser();
    session.userId = other.clerkUserId;
    const second = await openCase();
    vi.stubEnv("CRON_SECRET", "right");
    expect(await (await call("Bearer right")).json()).toEqual({ jobs: 2 });
    expect((await getInvestigation(user.id, first)).status).toBe("SUCCEEDED");
    expect((await getInvestigation(other.id, second)).status).toBe("SUCCEEDED");
  });
});
