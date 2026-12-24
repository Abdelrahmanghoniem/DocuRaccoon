import "server-only";
import type { Verification } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { VIEWS, type Filter, type Outcome, type Totals, type View } from "@/case/filter";
import type { Run } from "@/case/progress";
import type { Prisma } from "@/generated/prisma/client";
import { withOwner } from "../db/owner";
import { errors } from "../errors";

const RECENT_LIMIT = 50;
/** Fits on a screen, so nobody has to scroll through a long list. */
const PAGE_SIZE = 12;
const REPORT_LIMIT = 500;

const DISMISSED = { outcome: "CONTRADICTED", answer: "DOCS_RIGHT" } satisfies Prisma.ClaimWhereInput;
/** "Contradicted" means this everywhere: what the user called a false alarm is counted apart. */
const CONTRADICTED = { outcome: "CONTRADICTED", OR: [{ answer: null }, { answer: "DOCS_WRONG" }] } satisfies Prisma.ClaimWhereInput;

const OUTCOMES = {
  contradicted: CONTRADICTED,
  inconclusive: { outcome: "INCONCLUSIVE" },
  consistent: { outcome: "CONSISTENT" },
  "not-reviewed": { outcome: "NOT_REVIEWED" },
  dismissed: DISMISSED,
} satisfies Record<Outcome, Prisma.ClaimWhereInput>;

// The database sorts severity by its declaration order, LOW to HIGH. The id makes pages stable.
const IN_ORDER: Prisma.ClaimOrderByWithRelationInput[] = [
  { finding: { severity: "desc" } },
  { path: "asc" },
  { startLine: "asc" },
  { id: "asc" },
];
const EVIDENCE_ORDER: Prisma.EvidenceOrderByWithRelationInput[] = [{ kind: "asc" }, { path: "asc" }, { startLine: "asc" }, { id: "asc" }];
const WITH_EVIDENCE = { finding: { include: { evidence: { orderBy: EVIDENCE_ORDER } } } } satisfies Prisma.ClaimInclude;
/** What the page shows, and nothing else: all of it is sent to the browser. */
const SHOWN = {
  id: true,
  kind: true,
  outcome: true,
  text: true,
  path: true,
  startLine: true,
  endLine: true,
  answer: true,
  finding: {
    select: {
      id: true,
      verdict: true,
      severity: true,
      title: true,
      explanation: true,
      evidence: {
        orderBy: EVIDENCE_ORDER,
        select: { id: true, path: true, startLine: true, endLine: true, excerpt: true, searchedFor: true, filesSearched: true },
      },
    },
  },
} satisfies Prisma.ClaimSelect;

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
  const [found, outcomes, dismissals, unanswered, toFix] = await withOwner(ownerId, async (tx) => [
    await tx.investigation.findFirst({
      where: { id, ownerId },
      include: {
        repository: { select: { fullName: true, isPrivate: true, githubId: true } },
        job: { select: { attempts: true, leaseToken: true } },
      },
    }),
    await tx.claim.groupBy({ by: ["outcome", "kind"], where, _count: true }),
    await tx.claim.groupBy({ by: ["kind"], where: { ...where, ...DISMISSED }, _count: true }),
    await tx.claim.count({ where: { ...where, outcome: "CONTRADICTED", answer: null } }),
    await tx.claim.count({ where: { ...where, answer: "DOCS_WRONG" } }),
  ]);
  if (!found) throw errors.notFound("Case");
  const { job, ...investigation } = found;
  const run = {
    status: investigation.status,
    attempts: job?.attempts ?? 0,
    // Nobody holds a job that was tried and put back.
    isWaitingToRetry: job !== null && job.attempts > 0 && job.leaseToken === null,
  } satisfies Run;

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
    } satisfies Totals;
  };
  // Stored together with the results of the rules, which arrive before those of the AI.
  const hasResults = investigation.docsRead !== null;
  // Kept apart, so an AI opinion is never counted among what the rules proved.
  return { ...investigation, run, hasResults, unanswered, toFix, counts: countWhere(false), aiCounts: countWhere(true) };
}

/** Same meaning as verificationOf(). */
const VERIFIED_BY: Record<Verification, Prisma.ClaimWhereInput> = {
  rule: { kind: { not: "BEHAVIOR" }, outcome: { in: ["CONTRADICTED", "CONSISTENT"] } },
  ai: { kind: "BEHAVIOR", outcome: { in: ["CONTRADICTED", "CONSISTENT", "INCONCLUSIVE"] } },
  none: { OR: [{ outcome: { in: ["NOT_REVIEWED", "PENDING"] } }, { kind: { not: "BEHAVIOR" }, outcome: "INCONCLUSIVE" }] },
};

/** Same meaning as matches() in filter.ts. A test compares the two. */
function whereOf({ query, severity, kind, verification }: Filter): Prisma.ClaimWhereInput[] {
  const conditions: Prisma.ClaimWhereInput[] = [];
  if (severity) conditions.push({ outcome: "CONTRADICTED", finding: { severity } });
  if (kind) conditions.push({ kind });
  if (verification) conditions.push(VERIFIED_BY[verification]);
  if (query) {
    // Prisma does not escape these, and "MAIL_FROM" should not match "MAILXFROM".
    const text = { contains: query.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } as const;
    conditions.push({
      OR: [
        { text },
        { path: text },
        { finding: { OR: [{ title: text }, { explanation: text }, { evidence: { some: { path: text } } }] } },
      ],
    });
  }
  return conditions;
}

/** One page of a case's claims. A page that does not exist gives the nearest one that does. */
export async function listClaims(ownerId: string, investigationId: string, view: View, requestedPage: number, filter: Filter = {}) {
  const AND = whereOf(filter);
  const parts = VIEWS[view].map((outcome) => ({ investigationId, ownerId, ...OUTCOMES[outcome], AND }));
  return withOwner(ownerId, async (tx) => {
    const totals: number[] = [];
    for (const where of parts) totals.push(await tx.claim.count({ where }));
    const total = totals.reduce((sum, part) => sum + part, 0);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(Math.max(1, Math.trunc(requestedPage) || 1), pages);
    const claims: CaseClaim[] = [];
    let skip = (page - 1) * PAGE_SIZE;
    for (const [index, where] of parts.entries()) {
      const take = PAGE_SIZE - claims.length;
      if (take > 0 && skip < totals[index]!) claims.push(...(await tx.claim.findMany({ where, orderBy: IN_ORDER, skip, take, select: SHOWN })));
      skip = Math.max(0, skip - totals[index]!);
    }
    return { claims, page, pages, total };
  });
}

export const REVIEW_LIMIT = 200;

/** What a user goes through one by one: contradictions, those without an answer first, and all they called wrong themselves. */
export async function listToReview(ownerId: string, investigationId: string): Promise<CaseClaim[]> {
  return withOwner(ownerId, (tx) =>
    tx.claim.findMany({
      where: { investigationId, ownerId, OR: [{ outcome: "CONTRADICTED" }, { answer: "DOCS_WRONG" }] },
      orderBy: [{ answer: { sort: "asc", nulls: "first" } }, ...IN_ORDER],
      take: REVIEW_LIMIT,
      select: SHOWN,
    }),
  );
}

/** Everything a report shows. False alarms are only counted. */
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
