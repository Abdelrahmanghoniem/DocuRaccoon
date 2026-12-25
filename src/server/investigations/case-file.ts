import "server-only";
import type { Verification } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { FIX_LIMIT } from "@/case/fix-list";
import { PAGE_SIZE, VIEWS, type Filter, type Outcome, type Totals, type View } from "@/case/filter";
import type { Run } from "@/case/progress";
import type { Prisma } from "@/generated/prisma/client";
import { withOwner } from "../db/owner";
import { errors } from "../errors";

const RECENT_LIMIT = 50;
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
    // One query for both numbers: every trip to the database counts.
    const answers = await tx.claim.groupBy({
      by: ["investigationId", "answer"],
      where: { ownerId, investigationId: { in: investigations.map(({ id }) => id) }, outcome: "CONTRADICTED" },
      _count: true,
    });
    return investigations.map((row) => {
      const count = (isDismissed: boolean) =>
        answers
          .filter(({ investigationId, answer }) => investigationId === row.id && (answer === DISMISSED.answer) === isDismissed)
          .reduce((sum, group) => sum + group._count, 0);
      return { ...row, contradicted: count(false), dismissed: count(true) };
    });
  });
}

/** A case and how its claims turned out. */
export async function getInvestigation(ownerId: string, id: string) {
  const where = { investigationId: id, ownerId };
  const [found, groups] = await withOwner(ownerId, async (tx) => [
    await tx.investigation.findFirst({
      where: { id, ownerId },
      include: {
        repository: { select: { fullName: true, isPrivate: true, githubId: true } },
        job: { select: { attempts: true, leaseToken: true } },
      },
    }),
    // One query for every number on the page: each trip to the database counts.
    await tx.claim.groupBy({ by: ["outcome", "kind", "answer"], where, _count: true }),
  ]);
  if (!found) throw errors.notFound("Check");
  const { job, ...investigation } = found;
  const run = {
    status: investigation.status,
    attempts: job?.attempts ?? 0,
    // Nobody holds a job that was tried and put back.
    isWaitingToRetry: job !== null && job.attempts > 0 && job.leaseToken === null,
  } satisfies Run;

  type Group = (typeof groups)[number];
  const sumOf = (test: (group: Group) => boolean) => groups.filter(test).reduce((total, group) => total + group._count, 0);
  const unanswered = sumOf(({ outcome, answer }) => outcome === "CONTRADICTED" && answer === null);
  const countWhere = (isAi: boolean) => {
    const ofKind = ({ kind }: Group) => (kind === "BEHAVIOR") === isAi;
    const countOf = (outcome: Group["outcome"]) => sumOf((group) => ofKind(group) && group.outcome === outcome);
    const dismissed = sumOf((group) => ofKind(group) && group.outcome === DISMISSED.outcome && group.answer === DISMISSED.answer);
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
  return { ...investigation, run, hasResults, unanswered, counts: countWhere(false), aiCounts: countWhere(true) };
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

/** Everything the user confirmed as wrong, over all pages of a case. */
export async function listToFix(ownerId: string, investigationId: string): Promise<CaseClaim[]> {
  return withOwner(ownerId, (tx) =>
    tx.claim.findMany({
      where: { investigationId, ownerId, answer: "DOCS_WRONG" },
      orderBy: IN_ORDER,
      take: FIX_LIMIT,
      select: SHOWN,
    }),
  );
}

/** The first contradiction without an answer, and the page of the contradictions it is on. */
export async function firstOpen(ownerId: string, investigationId: string): Promise<{ id: string; page: number } | undefined> {
  const claims = await withOwner(ownerId, (tx) =>
    tx.claim.findMany({ where: { investigationId, ownerId, ...CONTRADICTED }, orderBy: IN_ORDER, select: { id: true, answer: true } }),
  );
  const index = claims.findIndex(({ answer }) => answer === null);
  return index === -1 ? undefined : { id: claims[index]!.id, page: Math.floor(index / PAGE_SIZE) + 1 };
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
