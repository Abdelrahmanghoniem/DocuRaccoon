import "server-only";
import { randomUUID } from "node:crypto";
import { ENGINE_VERSION } from "@/engine/investigate";
import { withOwner } from "../db/owner";
import { errors } from "../errors";
import { readHeadCommit, readRepository } from "../github/api";
import { withGitHub } from "../github/connection";
import { createJob } from "../jobs/queue";

const DAILY_LIMIT = 30;
const DAY_MS = 24 * 60 * 60_000;

/** Opens a case on the newest commit, or returns the one already running for this repository. */
export async function openInvestigation(ownerId: string, requestedId: string): Promise<{ id: string }> {
  // Only the id comes from the client. Everything stored is what GitHub says this user may read.
  const { githubId, commitSha, ...details } = await withGitHub(ownerId, async (token) => {
    const repository = await readRepository(token, requestedId);
    return { ...repository, commitSha: await readHeadCommit(token, repository) };
  });

  return withOwner(ownerId, async (tx) => {
    await tx.repository.createMany({ data: { ownerId, githubId, ...details }, skipDuplicates: true });
    const repository = await tx.repository.update({ where: { ownerId_githubId: { ownerId, githubId } }, data: details });
    const active = { ownerId, repositoryId: repository.id, status: { in: ["QUEUED" as const, "RUNNING" as const] } };
    const open = await tx.investigation.findFirst({ where: active, select: { id: true } });
    if (open) return open;

    const today = { ownerId, createdAt: { gt: new Date(Date.now() - DAY_MS) } };
    if ((await tx.investigation.count({ where: today })) >= DAILY_LIMIT) throw errors.dailyLimit(DAILY_LIMIT);
    // Updating the repository row above makes simultaneous requests wait here, so the second one sees the first's case.
    const id = randomUUID();
    await tx.investigation.create({
      data: { id, ownerId, repositoryId: repository.id, commitSha, engineVersion: ENGINE_VERSION },
    });
    await createJob(tx, ownerId, id);
    return { id };
  });
}

export async function getInvestigationStatus(ownerId: string, id: string) {
  const investigation = await withOwner(ownerId, (tx) =>
    tx.investigation.findFirst({ where: { id, ownerId }, select: { status: true } }),
  );
  if (!investigation) throw errors.notFound("Check");
  return investigation.status;
}
