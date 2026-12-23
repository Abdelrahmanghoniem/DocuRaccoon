import "server-only";
import { db } from "../db/client";
import { disconnect } from "../github/connection";

/**
 * Removes everything we hold about a deleted Clerk account. Clerk may deliver the same event twice, so an unknown id is
 * fine. Private rows go with the user through the foreign keys, which act below Row Level Security.
 */
export async function deleteUser(clerkUserId: string): Promise<void> {
  const user = await db().user.findUnique({ where: { clerkUserId }, select: { id: true } });
  if (!user) return;
  // Withdrawing the GitHub authorization is a courtesy. Its failure must not keep the data alive.
  await disconnect(user.id).catch((error: unknown) => console.error("GitHub authorization was not withdrawn", error));
  await db().$transaction([
    db().aiDailyUsage.deleteMany({ where: { scope: user.id } }),
    db().user.deleteMany({ where: { id: user.id } }),
  ]);
}
