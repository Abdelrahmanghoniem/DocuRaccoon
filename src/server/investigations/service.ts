import "server-only";
import { withOwner } from "../db/owner";

const RECENT_LIMIT = 50;

export async function listInvestigations(ownerId: string) {
  return withOwner(ownerId, (tx) =>
    tx.investigation.findMany({
      where: { ownerId },
      orderBy: { createdAt: "desc" },
      take: RECENT_LIMIT,
      select: {
        id: true,
        status: true,
        commitSha: true,
        createdAt: true,
        repository: { select: { fullName: true } },
      },
    }),
  );
}
