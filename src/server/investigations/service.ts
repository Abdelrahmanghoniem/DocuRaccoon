import "server-only";
import { randomUUID } from "node:crypto";
import { ENGINE_VERSION } from "@/engine/investigate";
import { withOwner } from "../db/owner";
import { errors } from "../errors";
import { readHeadCommit, readRepository } from "../github/api";
import { withGitHub } from "../github/connection";
import { createJob } from "../jobs/queue";

const RECENT_LIMIT = 50;
const DAILY_LIMIT = 30;
const DAY_MS = 24 * 60 * 60_000;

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
  if (!investigation) throw errors.notFound("Case");
  return investigation.status;
}

const SEVERITY_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export async function getInvestigation(ownerId: string, id: string) {
  const [investigation, outcomes] = await withOwner(ownerId, async (tx) => [
    await tx.investigation.findFirst({
      where: { id, ownerId },
      include: {
        repository: { select: { fullName: true, isPrivate: true } },
        claims: {
          where: { ownerId, outcome: "CONTRADICTED" },
          orderBy: [{ path: "asc" }, { startLine: "asc" }],
          include: { finding: { include: { evidence: true } } },
        },
      },
    }),
    await tx.claim.groupBy({ by: ["outcome", "kind"], where: { investigationId: id, ownerId }, _count: true }),
  ]);
  if (!investigation) throw errors.notFound("Case");

  const { claims, ...details } = investigation;
  const countWhere = (isAi: boolean) => {
    const countOf = (outcome: string) =>
      outcomes.filter((group) => group.outcome === outcome && (group.kind === "BEHAVIOR") === isAi).reduce((sum, group) => sum + group._count, 0);
    return {
      contradicted: countOf("CONTRADICTED"),
      inconclusive: countOf("INCONCLUSIVE"),
      consistent: countOf("CONSISTENT"),
      notReviewed: countOf("NOT_REVIEWED"),
    };
  };
  return {
    ...details,
    // Kept apart, so an AI opinion is never counted among what the rules proved.
    counts: countWhere(false),
    aiCounts: countWhere(true),
    contradictions: claims
      .flatMap(({ finding, ...claim }) => (finding ? [{ claim, finding }] : []))
      .sort((a, b) => SEVERITY_ORDER[a.finding.severity] - SEVERITY_ORDER[b.finding.severity]),
  };
}
