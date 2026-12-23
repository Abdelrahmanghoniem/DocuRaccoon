import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./client";

export type Tx = Prisma.TransactionClient;

/**
 * Runs `fn` in a transaction where Row Level Security exposes only this owner's rows. The setting is
 * transaction-local, so it cannot leak to the next user of a pooled connection.
 *
 * `ownerId` must come from requireUser() or, in background work, from the claimed Job row. Never from client input. Do not call GitHub or an AI provider inside `fn`:
 * it would hold a database connection open for the whole request.
 */
export async function withOwner<T>(ownerId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!ownerId) throw new Error("withOwner requires an ownerId");
  return db().$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.user_id', ${ownerId}, true)`;
      return fn(tx);
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}
