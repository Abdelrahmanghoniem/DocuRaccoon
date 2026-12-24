import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { withOwner, type Tx } from "@/server/db/owner";
import { createUser, createUserWithCase, repositoryData } from "./fixtures";

const TABLES = ["GitHubConnection", "Repository", "Investigation", "Claim", "Finding", "Evidence", "AiVerdictCache"] as const;

const count = async (tx: Pick<Tx, "$queryRawUnsafe">, table: string) => {
  const [row] = await tx.$queryRawUnsafe<{ n: number }[]>(`SELECT count(*)::int AS n FROM "${table}"`);
  return row?.n;
};

let alice: Awaited<ReturnType<typeof createUserWithCase>>;
let bob: Awaited<ReturnType<typeof createUser>>;

beforeAll(async () => {
  alice = await createUserWithCase();
  bob = await createUser();
});

// Raw SQL with no owner filter: these prove the database itself isolates users, even if a query forgets to.
describe.each(TABLES)("%s", (table) => {
  it("is visible to its owner", async () => {
    expect(await withOwner(alice.user.id, (tx) => count(tx, table))).toBe(1);
  });

  it("is invisible to another user", async () => {
    expect(await withOwner(bob.id, (tx) => count(tx, table))).toBe(0);
  });

  it("cannot be updated, deleted or taken over by another user", async () => {
    const affected = await withOwner(bob.id, async (tx) => [
      await tx.$executeRawUnsafe(`UPDATE "${table}" SET "ownerId" = '${bob.id}'`),
      await tx.$executeRawUnsafe(`DELETE FROM "${table}"`),
    ]);
    expect(affected).toEqual([0, 0]);
    expect(await withOwner(alice.user.id, (tx) => count(tx, table))).toBe(1);
  });

  it("returns nothing outside withOwner", async () => {
    expect(await count(db(), table)).toBe(0);
  });
});

describe("ownership rules", () => {
  it("rejects creating a row for someone else", async () => {
    await expect(
      withOwner(bob.id, (tx) => tx.repository.create({ data: repositoryData(alice.user.id) })),
    ).rejects.toThrow(/row-level security/i);
  });

  it("rejects attaching a child to another user's parent", async () => {
    await expect(
      withOwner(bob.id, (tx) =>
        tx.investigation.create({
          data: { ownerId: bob.id, repositoryId: alice.repository.id, commitSha: "x", engineVersion: "test" },
        }),
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it("does not carry a user over to the next query on the same connection", async () => {
    await withOwner(alice.user.id, (tx) => count(tx, "Repository"));
    expect(await count(db(), "Repository")).toBe(0);
    await expect(
      withOwner(alice.user.id, () => Promise.reject(new Error("rolled back"))),
    ).rejects.toThrow("rolled back");
    expect(await count(db(), "Repository")).toBe(0);
  });

  it("refuses an empty owner", async () => {
    await expect(withOwner("", async () => 1)).rejects.toThrow(/ownerId/);
  });

  it("requires forced RLS and a policy on every table that has an ownerId", async () => {
    const tables = await db().$queryRaw<{ name: string; protected: boolean }[]>`
      SELECT c.relname AS name,
             c.relrowsecurity AND c.relforcerowsecurity
               AND EXISTS (SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid) AS protected
      FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid
      WHERE c.relkind = 'r' AND a.attname = 'ownerId' AND NOT a.attisdropped
        AND c.relname <> 'Job' -- Ids and lease state only; the sweep must find work before it knows the owner.`;
    expect(tables.length).toBeGreaterThanOrEqual(TABLES.length);
    expect(tables.filter((t) => !t.protected)).toEqual([]);
  });

  it("connects as a role that cannot bypass RLS", async () => {
    const [role] = await db().$queryRaw<{ rolsuper: boolean; rolbypassrls: boolean }[]>`
      SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`;
    expect(role).toEqual({ rolsuper: false, rolbypassrls: false });
  });
});

describe("evidence", () => {
  it("rejects an excerpt without exact lines", async () => {
    await expect(
      withOwner(alice.user.id, (tx) =>
        tx.evidence.create({
          data: { ownerId: alice.user.id, findingId: alice.finding.id, kind: "EXCERPT", path: "a.ts", excerpt: "x" },
        }),
      ),
    ).rejects.toThrow(/Evidence_is_traceable/);
  });
});
