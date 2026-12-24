import { expect, it } from "vitest";

// Real parallel connections, otherwise the race below could never happen.
process.env.DB_POOL_MAX = "8";

it("creates one user when several first requests arrive at once", async () => {
  const { ensureUser } = await import("@/server/auth/users");
  const users = await Promise.all(Array.from({ length: 8 }, () => ensureUser("clerk_race")));
  expect(new Set(users.map((user) => user.id)).size).toBe(1);
});
