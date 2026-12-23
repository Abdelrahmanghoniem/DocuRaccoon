import { beforeEach, describe, expect, it, vi } from "vitest";
import { withOwner } from "@/server/db/owner";
import { DELETE, GET } from "@/app/api/repositories/[id]/route";
import { listInvestigations } from "@/server/investigations/case-file";
import { createUser, createUserWithCase } from "./fixtures";

const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: session.userId }) }));

const request = new Request("http://localhost/api/repositories/x");
const context = (id: string) => ({ params: Promise.resolve({ id }) });

let alice: Awaited<ReturnType<typeof createUserWithCase>>;
let bob: Awaited<ReturnType<typeof createUser>>;
beforeEach(async () => {
  alice = await createUserWithCase();
  bob = await createUser();
});

describe("/api/repositories/[id]", () => {
  it("answers 401 when signed out", async () => {
    session.userId = null;
    expect((await GET(request, context(alice.repository.id))).status).toBe(401);
    expect((await DELETE(request, context(alice.repository.id))).status).toBe(401);
  });

  it("returns the owner's repository", async () => {
    session.userId = alice.user.clerkUserId;
    const response = await GET(request, context(alice.repository.id));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ id: alice.repository.id, fullName: "acme/api" });
    expect(body).not.toHaveProperty("ownerId");
  });

  it("answers the same 404 for another user's repository as for a missing one", async () => {
    session.userId = bob.clerkUserId;
    const foreign = await GET(request, context(alice.repository.id));
    const missing = await GET(request, context("does-not-exist"));
    expect([foreign.status, missing.status]).toEqual([404, 404]);
    expect(await foreign.json()).toEqual(await missing.json());
  });

  it("does not let another user delete it", async () => {
    session.userId = bob.clerkUserId;
    expect((await DELETE(request, context(alice.repository.id))).status).toBe(404);
    expect(await withOwner(alice.user.id, (tx) => tx.repository.count())).toBe(1);
  });

  it("deletes the owner's repository and everything under it", async () => {
    session.userId = alice.user.clerkUserId;
    expect((await DELETE(request, context(alice.repository.id))).status).toBe(204);
    const left = await withOwner(alice.user.id, async (tx) => [
      await tx.repository.count(),
      await tx.investigation.count(),
      await tx.claim.count(),
      await tx.finding.count(),
      await tx.evidence.count(),
    ]);
    expect(left).toEqual([0, 0, 0, 0, 0]);
  });
});

it("lists only the owner's investigations", async () => {
  expect(await listInvestigations(alice.user.id)).toHaveLength(1);
  expect(await listInvestigations(bob.id)).toEqual([]);
});
