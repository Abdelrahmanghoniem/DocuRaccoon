import "server-only";
import { db } from "../db/client";

/**
 * Maps a verified Clerk user to our own id, creating it on first sight. A page load fires several requests at once, so
 * creation uses ON CONFLICT DO NOTHING. Prisma's `upsert` reads before writing and fails in that race.
 */
export async function ensureUser(clerkUserId: string): Promise<{ id: string }> {
  const query = { where: { clerkUserId }, select: { id: true } };
  const existing = await db().user.findUnique(query);
  if (existing) return existing;
  await db().user.createMany({ data: { clerkUserId }, skipDuplicates: true });
  return db().user.findUniqueOrThrow(query);
}
