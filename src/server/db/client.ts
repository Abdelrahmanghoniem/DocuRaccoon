import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "../env";

function createClient() {
  const { DATABASE_URL, DB_POOL_MAX } = env();
  const adapter = new PrismaPg({
    connectionString: DATABASE_URL,
    max: DB_POOL_MAX,
    // Neon closes idle connections and suspends idle databases, so recycle quickly and allow time to wake up.
    idleTimeoutMillis: 10_000,
    maxLifetimeSeconds: 60,
    connectionTimeoutMillis: 30_000,
  });
  return new PrismaClient({ adapter });
}

// Reused across hot reloads in development.
const globalForPrisma = globalThis as unknown as { docuraccoonPrisma?: PrismaClient };

/** Direct access is only for `User` and `Job`. Private tables return nothing here: use withOwner(). */
export function db(): PrismaClient {
  globalForPrisma.docuraccoonPrisma ??= createClient();
  return globalForPrisma.docuraccoonPrisma;
}
