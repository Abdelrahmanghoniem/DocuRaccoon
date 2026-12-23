import "server-only";
import { db } from "../db/client";

/** Just below Groq's free limits (100 requests and 200,000 tokens a day), which the whole app shares. */
const APP_LIMIT = { requests: 90, tokens: 180_000 };
/** So one person cannot use up the day for everyone. */
const USER_LIMIT = { requests: 20, tokens: 60_000 };

export interface Reservation {
  day: string;
  scopes: string[];
  tokens: number;
}

class LimitReached extends Error {}

/** Counts a request before it is made, so simultaneous requests cannot pass the limit together. Undefined at the limit. */
export async function reserve(ownerId: string, tokens: number): Promise<Reservation | undefined> {
  const day = new Date().toISOString().slice(0, 10);
  const limits = [["app", APP_LIMIT], [ownerId, USER_LIMIT]] as const;
  try {
    await db().$transaction(async (tx) => {
      for (const [scope, limit] of limits) {
        const counted = await tx.$executeRaw`
          INSERT INTO "AiDailyUsage" ("day", "scope", "requests", "tokens") VALUES (${day}::date, ${scope}, 1, ${tokens})
          ON CONFLICT ("day", "scope") DO UPDATE
          SET "requests" = "AiDailyUsage"."requests" + 1, "tokens" = "AiDailyUsage"."tokens" + ${tokens}
          WHERE "AiDailyUsage"."requests" < ${limit.requests} AND "AiDailyUsage"."tokens" + ${tokens} <= ${limit.tokens}`;
        if (counted === 0) throw new LimitReached();
      }
    });
  } catch (error) {
    if (error instanceof LimitReached) return undefined;
    throw error;
  }
  return { day, scopes: limits.map(([scope]) => scope), tokens };
}

/** Replaces the estimate with what was really used. `null` when the provider turned the request away uncounted. */
export async function settle({ day, scopes, tokens }: Reservation, used: number | null): Promise<void> {
  await db().aiDailyUsage.updateMany({
    where: { day: new Date(day), scope: { in: scopes } },
    data: { tokens: { increment: (used ?? 0) - tokens }, requests: { increment: used === null ? -1 : 0 } },
  });
}
