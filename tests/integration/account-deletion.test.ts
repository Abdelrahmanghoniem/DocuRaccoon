import { createHmac, randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/webhooks/clerk/route";
import { db } from "@/server/db/client";
import { withOwner } from "@/server/db/owner";
import { createUserWithCase } from "./fixtures";
import { GitHubStub } from "./github-stub";

const KEY = randomBytes(24);
let github: GitHubStub;
beforeEach(() => {
  github = new GitHubStub().install();
  vi.stubEnv("CLERK_WEBHOOK_SIGNING_SECRET", `whsec_${KEY.toString("base64")}`);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

interface Delivery {
  key?: Buffer;
  sentAt?: number;
  /** What arrives, when it differs from what was signed. */
  tamperedBody?: string;
}

function deliver(clerkUserId: string, type = "user.deleted", { key = KEY, sentAt = Date.now(), tamperedBody }: Delivery = {}) {
  const body = JSON.stringify({ type, object: "event", data: { id: clerkUserId, object: "user", deleted: true } });
  const id = "msg_1";
  const timestamp = Math.floor(sentAt / 1000).toString();
  const signature = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  return POST(
    new NextRequest("http://localhost:3000/api/webhooks/clerk", {
      method: "POST",
      headers: { "svix-id": id, "svix-timestamp": timestamp, "svix-signature": `v1,${signature}` },
      body: tamperedBody ?? body,
    }),
  );
}

const exists = async (id: string) => (await db().user.count({ where: { id } })) === 1;

async function countRows(ownerId: string) {
  const counts = await withOwner(ownerId, async (tx) => [
    await tx.repository.count(),
    await tx.investigation.count(),
    await tx.claim.count(),
    await tx.finding.count(),
    await tx.evidence.count(),
    await tx.gitHubConnection.count(),
    await tx.aiVerdictCache.count(),
  ]);
  return counts.reduce((sum, count) => sum + count, 0);
}

it("deletes everything about the account and nothing about anyone else", async () => {
  const [gone, stays] = [await createUserWithCase(), await createUserWithCase()];
  const day = new Date("2026-01-01");
  for (const { user } of [gone, stays]) await db().aiDailyUsage.create({ data: { day, scope: user.id, requests: 1, tokens: 1 } });

  expect((await deliver(gone.user.clerkUserId)).status).toBe(204);

  expect(await exists(gone.user.id)).toBe(false);
  expect(await countRows(gone.user.id)).toBe(0);
  expect(await db().aiDailyUsage.count({ where: { scope: gone.user.id } })).toBe(0);
  expect(await exists(stays.user.id)).toBe(true);
  expect(await countRows(stays.user.id)).toBe(7);
  expect(await db().aiDailyUsage.count({ where: { scope: stays.user.id } })).toBe(1);
});

it("accepts the same delivery twice and an account it never saw", async () => {
  const { user } = await createUserWithCase();
  expect((await deliver(user.clerkUserId)).status).toBe(204);
  expect((await deliver(user.clerkUserId)).status).toBe(204);
  expect((await deliver("clerk_unknown")).status).toBe(204);
});

it("refuses deliveries that Clerk did not sign", async () => {
  const { user } = await createUserWithCase();
  const forgedBody = JSON.stringify({ type: "user.deleted", object: "event", data: { id: user.clerkUserId } });
  const responses = [
    await deliver(user.clerkUserId, "user.deleted", { key: randomBytes(24) }),
    await deliver("clerk_other", "user.deleted", { tamperedBody: forgedBody }),
    await deliver(user.clerkUserId, "user.deleted", { sentAt: Date.now() - 3_600_000 }),
    await POST(new NextRequest("http://localhost:3000/api/webhooks/clerk", { method: "POST", body: forgedBody })),
  ];
  expect(responses.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
  expect(await exists(user.id)).toBe(true);
});

it("refuses everything while no signing secret is set", async () => {
  const { user } = await createUserWithCase();
  vi.stubEnv("CLERK_WEBHOOK_SIGNING_SECRET", "");
  expect((await deliver(user.clerkUserId)).status).toBe(401);
  expect(await exists(user.id)).toBe(true);
});

it("ignores other events", async () => {
  const { user } = await createUserWithCase();
  expect((await deliver(user.clerkUserId, "user.updated")).status).toBe(204);
  expect(await exists(user.id)).toBe(true);
});

it("deletes the data even when GitHub cannot be told", async () => {
  const { user } = await createUserWithCase();
  vi.stubEnv("GITHUB_APP_CLIENT_ID", "");
  github.overrides["/applications/"] = () => new Response(null, { status: 500 });
  expect((await deliver(user.clerkUserId)).status).toBe(204);
  expect(await exists(user.id)).toBe(false);
});
