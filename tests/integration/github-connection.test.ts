import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/api/github/callback/route";
import { GET as connect } from "@/app/api/github/connect/route";
import { DELETE as disconnect } from "@/app/api/github/connection/route";
import { withOwner } from "@/server/db/owner";
import { listRepositories } from "@/server/github/api";
import { connectedLogin, withGitHub } from "@/server/github/connection";
import { createUser } from "./fixtures";
import { GitHubStub } from "./github-stub";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: session.userId }) }));

let github: GitHubStub;
let user: Awaited<ReturnType<typeof createUser>>;
beforeEach(async () => {
  github = new GitHubStub().install();
  user = await createUser();
  session.userId = user.clerkUserId;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const row = () => withOwner(user.id, (tx) => tx.gitHubConnection.findUnique({ where: { ownerId: user.id } }));

async function start() {
  const response = await connect();
  const url = new URL(response.headers.get("location")!);
  return { url, state: url.searchParams.get("state")!, cookie: response.headers.get("set-cookie")! };
}

const comeBack = (state: string, cookie?: string) =>
  callback(
    new NextRequest(`http://localhost:3000/api/github/callback?code=abc&state=${state}`, {
      headers: cookie ? { cookie: cookie.split(";")[0]! } : {},
    }),
  );

async function connectUser() {
  const { state, cookie } = await start();
  await comeBack(state, cookie);
}

const expire = () =>
  withOwner(user.id, (tx) =>
    tx.gitHubConnection.update({ where: { ownerId: user.id }, data: { accessTokenExpiresAt: new Date(0) } }),
  );

describe("connecting", () => {
  it("sends the user to GitHub with a protected attempt", async () => {
    const { url, cookie } = await start();
    expect(url.origin).toBe("https://github.com");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/github/callback");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.has("scope")).toBe(false);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
  });

  it("stores encrypted tokens", async () => {
    const { state, cookie } = await start();
    const response = await comeBack(state, cookie);
    expect(response.headers.get("location")).toBe("http://localhost:3000/repositories");
    expect(await connectedLogin(user.id)).toBe("octo");
    expect(JSON.stringify(await row())).not.toMatch(/access-1|refresh-1/);
  });

  it("rejects an answer without the cookie, with another state, or for another user", async () => {
    const { state, cookie } = await start();
    await comeBack(state);
    await comeBack("other", cookie);
    const other = await createUser();
    session.userId = other.clerkUserId;
    const response = await comeBack(state, cookie);
    expect(response.headers.get("location")).toContain("problem=connect");
    expect(await connectedLogin(user.id)).toBeUndefined();
    expect(await connectedLogin(other.id)).toBeUndefined();
    expect(github.requests).toEqual([]);
  });

  it("sends signed-out visitors away without contacting GitHub", async () => {
    session.userId = null;
    expect((await connect()).headers.get("location")).toContain("/repositories?problem=connect");
    expect((await disconnect()).status).toBe(401);
  });

  it("lists the repositories the user chose", async () => {
    await connectUser();
    const list = await withGitHub(user.id, listRepositories);
    expect(list).toMatchObject({ isComplete: true, repositories: [{ fullName: "acme/orders", githubId: String(github.id) }] });
  });
});

describe("tokens", () => {
  beforeEach(connectUser);

  it("refreshes an expired token once for simultaneous requests", async () => {
    await expire();
    github.requests = [];
    github.validTokens = new Set(["access-2"]);
    github.tokenAnswer = () => ({ access_token: "access-2", expires_in: 28_800, refresh_token: "refresh-2" });
    const used = await Promise.all([1, 2, 3].map(() => withGitHub(user.id, async (token) => token)));
    expect(used).toEqual(["access-2", "access-2", "access-2"]);
    expect(github.requests.filter(({ url }) => url.endsWith("/access_token"))).toHaveLength(1);
  });

  it("asks to connect again when the refresh token is dead, which GitHub reports with status 200", async () => {
    await expire();
    github.tokenAnswer = () => ({ error: "bad_refresh_token" });
    await expect(withGitHub(user.id, listRepositories)).rejects.toMatchObject({ code: "GITHUB_NOT_CONNECTED" });
    expect(await row()).toBeNull();
  });

  it("keeps the connection when GitHub is down during a refresh", async () => {
    await expire();
    github.overrides["/access_token"] = () => Promise.reject(new TypeError("fetch failed"));
    await expect(withGitHub(user.id, listRepositories)).rejects.toMatchObject({ code: "GITHUB_UNAVAILABLE" });
    expect(await row()).toMatchObject({ refreshLeaseUntil: null });
  });

  it("forgets a token revoked on GitHub", async () => {
    github.validTokens.clear();
    await expect(withGitHub(user.id, listRepositories)).rejects.toMatchObject({ code: "GITHUB_NOT_CONNECTED" });
    expect(await row()).toBeNull();
  });

  it("asks to try again when another request refreshed the token during the work", async () => {
    const work = withGitHub(user.id, async (token) => {
      await expire();
      github.tokenAnswer = () => ({ access_token: "access-2", expires_in: 28_800, refresh_token: "refresh-2" });
      await withGitHub(user.id, async () => undefined);
      github.validTokens = new Set(["access-2"]);
      return listRepositories(token);
    });
    await expect(work).rejects.toMatchObject({ code: "GITHUB_UNAVAILABLE" });
    expect(await row()).not.toBeNull();
  });

  it("cannot read tokens copied to another user's row", async () => {
    const other = await createUser();
    const { accessToken } = (await row())!;
    await withOwner(other.id, (tx) => tx.gitHubConnection.create({ data: { ownerId: other.id, login: "x", accessToken } }));
    await expect(withGitHub(other.id, listRepositories)).rejects.toMatchObject({ code: "GITHUB_NOT_CONNECTED" });
  });

  it("disconnects here and at GitHub, for this user only", async () => {
    const other = await createUser();
    session.userId = other.clerkUserId;
    await disconnect();
    expect(await row()).not.toBeNull();
    session.userId = user.clerkUserId;
    expect((await disconnect()).status).toBe(204);
    expect(await row()).toBeNull();
    expect(github.requests.at(-1)).toMatchObject({ url: expect.stringContaining("/grant"), body: '{"access_token":"access-1"}' });
  });
});
