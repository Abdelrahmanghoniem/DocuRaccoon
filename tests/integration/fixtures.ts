import { randomUUID } from "node:crypto";
import { db } from "@/server/db/client";
import { withOwner } from "@/server/db/owner";

export async function createUser() {
  return db().user.create({ data: { clerkUserId: `clerk_${randomUUID()}` } });
}

export const repositoryData = (ownerId: string) => ({
  ownerId,
  githubId: randomUUID(),
  fullName: "acme/api",
  defaultBranch: "main",
  isPrivate: false,
});

/** A user with one row in every private table. */
export async function createUserWithCase() {
  const user = await createUser();
  const ownerId = user.id;
  const rows = await withOwner(ownerId, async (tx) => {
    await tx.gitHubConnection.create({ data: { ownerId, login: "octo", accessToken: "encrypted" } });
    await tx.aiVerdictCache.create({ data: { ownerId, key: "key", judgment: {} } });
    const repository = await tx.repository.create({ data: repositoryData(ownerId) });
    const investigation = await tx.investigation.create({
      data: { ownerId, repositoryId: repository.id, commitSha: "3f9c2e1", engineVersion: "test" },
    });
    const claim = await tx.claim.create({
      data: {
        ownerId,
        investigationId: investigation.id,
        kind: "ENV_VAR",
        text: "Set REDIS_URL",
        path: "README.md",
        startLine: 42,
        endLine: 42,
      },
    });
    const finding = await tx.finding.create({
      data: { ownerId, claimId: claim.id, verdict: "VERIFIED", severity: "HIGH", title: "Never read", explanation: "-" },
    });
    const evidence = await tx.evidence.create({
      data: { ownerId, findingId: finding.id, kind: "ABSENCE", searchedFor: "REDIS_URL", filesSearched: 84, filesSkipped: 0 },
    });
    return { repository, investigation, claim, finding, evidence };
  });
  return { user, ...rows };
}
