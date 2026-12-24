import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { withOwner } from "../db/owner";
import { errors } from "../errors";

const RECENT_LIMIT = 50;
const PAGE_SIZE = 25;
const REPORT_LIMIT = 500;

const DISMISSED = { outcome: "CONTRADICTED", finding: { dismissedAt: { not: null } } } satisfies Prisma.ClaimWhereInput;
/** "Contradicted" means this everywhere: a dismissed finding is counted apart. */
const CONTRADICTED = { outcome: "CONTRADICTED", finding: { dismissedAt: null } } satisfies Prisma.ClaimWhereInput;

const VIEWS = {
  contradicted: CONTRADICTED,
  inconclusive: { outcome: "INCONCLUSIVE" },
  consistent: { outcome: "CONSISTENT" },
  "not-reviewed": { outcome: "NOT_REVIEWED" },
  dismissed: DISMISSED,
} satisfies Record<string, Prisma.ClaimWhereInput>;
export type View = keyof typeof VIEWS;
export const VIEW_NAMES = Object.keys(VIEWS) as View[];
export const isView = (value: unknown): value is View => typeof value === "string" && Object.hasOwn(VIEWS, value);

// The database sorts severity by its declaration order, LOW to HIGH. The id makes pages stable.
const IN_ORDER: Prisma.ClaimOrderByWithRelationInput[] = [
  { finding: { severity: "desc" } },
  { path: "asc" },
  { startLine: "asc" },
  { id: "asc" },
];
const WITH_EVIDENCE = {
  finding: { include: { evidence: { orderBy: [{ kind: "asc" }, { path: "asc" }, { startLine: "asc" }, { id: "asc" }] } } },
} satisfies Prisma.ClaimInclude;

export async function listInvestigations(ownerId: string) {
  return withOwner(ownerId, async (tx) => {
    const investigations = await tx.investigation.findMany({
      where: { ownerId },
      orderBy: { createdAt: "desc" },
      take: RECENT_LIMIT,
      select: { id: true, status: true, commitSha: true, createdAt: true, repository: { select: { fullName: true } } },
    });
    const ids = investigations.map(({ id }) => id);
    const countBy = async (view: Prisma.ClaimWhereInput) => {
      const where = { ownerId, investigationId: { in: ids }, ...view };
      const groups = await tx.claim.groupBy({ by: ["investigationId"], where, _count: true });
      return new Map(groups.map((group) => [group.investigationId, group._count]));
    };
    const contradicted = await countBy(CONTRADICTED);
    const dismissed = await countBy(DISMISSED);
    return investigations.map((row) => ({
      ...row,
      contradicted: contradicted.get(row.id) ?? 0,
      dismissed: dismissed.get(row.id) ?? 0,
    }));
  });
}

/** A case and how its claims turned out. */
export async function getInvestigation(ownerId: string, id: string) {
  const where = { investigationId: id, ownerId };
  const [investigation, outcomes, dismissals] = await withOwner(ownerId, async (tx) => [
    await tx.investigation.findFirst({
      where: { id, ownerId },
      include: { repository: { select: { fullName: true, isPrivate: true, githubId: true } } },
    }),
    await tx.claim.groupBy({ by: ["outcome", "kind"], where, _count: true }),
    await tx.claim.groupBy({ by: ["kind"], where: { ...where, ...DISMISSED }, _count: true }),
  ]);
  if (!investigation) throw errors.notFound("Case");

  const countWhere = (isAi: boolean) => {
    const sum = (groups: { kind: string; _count: number }[]) =>
      groups.filter(({ kind }) => (kind === "BEHAVIOR") === isAi).reduce((total, group) => total + group._count, 0);
    const countOf = (outcome: string) => sum(outcomes.filter((group) => group.outcome === outcome));
    const dismissed = sum(dismissals);
    return {
      contradicted: countOf("CONTRADICTED") - dismissed,
      inconclusive: countOf("INCONCLUSIVE"),
      consistent: countOf("CONSISTENT"),
      "not-reviewed": countOf("NOT_REVIEWED"),
      dismissed,
    } satisfies Record<View, number>;
  };
  // Kept apart, so an AI opinion is never counted among what the rules proved.
  return { ...investigation, counts: countWhere(false), aiCounts: countWhere(true) };
}

/** One page of a case's claims. A page that does not exist gives the nearest one that does. */
export async function listClaims(ownerId: string, investigationId: string, view: View, requestedPage: number) {
  const where = { investigationId, ownerId, ...VIEWS[view] };
  return withOwner(ownerId, async (tx) => {
    const total = await tx.claim.count({ where });
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), pages);
    const claims = await tx.claim.findMany({
      where,
      orderBy: IN_ORDER,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: WITH_EVIDENCE,
    });
    return { claims, page, pages, total };
  });
}

/** Everything a report shows. Dismissed findings are only counted. */
export async function getReport(ownerId: string, id: string) {
  const investigation = await getInvestigation(ownerId, id);
  const claims = await withOwner(ownerId, (tx) =>
    tx.claim.findMany({
      where: { investigationId: id, ownerId, ...CONTRADICTED },
      orderBy: IN_ORDER,
      take: REPORT_LIMIT,
      include: WITH_EVIDENCE,
    }),
  );
  return {
    ...investigation,
    contradictions: claims.flatMap(({ finding, ...claim }) => (finding ? [{ claim, finding }] : [])),
  };
}
export type Report = Awaited<ReturnType<typeof getReport>>;
