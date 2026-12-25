import "server-only";
import type { z } from "zod";
import { askDefender, askJudge, conclude, readDefence, readJudgments, type Judgment, type Question } from "@/engine/judgment";
import type { ReviewItem } from "@/engine/shortlist";
import type { ReviewResult, Statement } from "@/engine/types";
import { cacheKey, readCache, writeCache } from "./cache";
import { AiError, type AiProvider } from "./provider";
import { reserve, settle } from "./usage";

// Groq's free tier allows 8,000 tokens a minute, so a judgment and its defence should fit in one minute together.
const BATCH_SIZE = 4;
const MAX_BATCHES = 3;
const MAX_OUTPUT_TOKENS = 1_500;
/** A bigger request can never fit into Groq's limit for one minute. */
const MAX_REQUEST_TOKENS = 7_000;
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_WAITS = 2;
/** These say something about one batch only. After any other problem the next batch would fail too. */
const isAboutOneBatch = (error: unknown) => error instanceof AiError && (error.reason === "INVALID_ANSWER" || error.reason === "TOO_LARGE");
/** Code has short words and many symbols: about three characters per token. */
const estimateTokens = ({ system, input }: Question) => Math.ceil((system.length + input.length) / 3) + MAX_OUTPUT_TOKENS;

export type Reviewed = { claim: Statement } & ReviewResult;

const toReviewed = (item: ReviewItem, judgment: Judgment): Reviewed => ({ claim: item.claim, ...conclude(item, judgment) });

/**
 * Asks the AI about each item until the work, the quota or the time runs out. Never fails: what was not answered comes
 * back as NOT_REVIEWED. Finished batches are cached at once, so an interrupted run does not pay for them again, and
 * handed to `onAnswered`, so nobody has to wait for the last batch to read the first.
 */
export async function reviewStatements(
  ownerId: string,
  items: ReviewItem[],
  provider: AiProvider | undefined,
  deadline: number,
  onAnswered: (answered: Reviewed[]) => Promise<void> = async () => {},
): Promise<Reviewed[]> {
  const judgments = new Map<ReviewItem, Judgment>();
  if (provider && items.length > 0) {
    try {
      await judgeAll(ownerId, items, provider, deadline, judgments, onAnswered);
    } catch (error) {
      if (!(error instanceof AiError)) console.error("AI review stopped", { ownerId, error });
    }
  }
  return items.map((item) => {
    const judgment = judgments.get(item);
    return judgment ? toReviewed(item, judgment) : { claim: item.claim, outcome: "NOT_REVIEWED" };
  });
}

async function judgeAll(
  ownerId: string,
  items: ReviewItem[],
  provider: AiProvider,
  deadline: number,
  judgments: Map<ReviewItem, Judgment>,
  onAnswered: (answered: Reviewed[]) => Promise<void>,
): Promise<void> {
  const keys = new Map(items.map((item) => [item, cacheKey(provider.model, item)]));
  const cached = await readCache(ownerId, [...keys.values()]);
  for (const [item, key] of keys) if (cached.has(key)) judgments.set(item, cached.get(key)!);
  if (judgments.size > 0) await onAnswered([...judgments].map(([item, judgment]) => toReviewed(item, judgment)));

  const keep = async (answered: Judged[]) => {
    if (answered.length === 0) return;
    for (const { item, judgment } of answered) judgments.set(item, judgment);
    await writeCache(ownerId, answered.map(({ item, judgment }) => ({ key: keys.get(item)!, judgment })));
    await onAnswered(answered.map(({ item, judgment }) => toReviewed(item, judgment)));
  };
  const open = items.filter((item) => !judgments.has(item)).slice(0, BATCH_SIZE * MAX_BATCHES);
  for (let start = 0; start < open.length; start += BATCH_SIZE) {
    try {
      await judgeBatch(ownerId, open.slice(start, start + BATCH_SIZE), provider, deadline, keep);
    } catch (error) {
      if (!isAboutOneBatch(error)) throw error;
    }
  }
}

type Judged = { item: ReviewItem; judgment: Judgment };

/** A contradiction only counts after a second request has argued for the documentation. */
async function judgeBatch(
  ownerId: string,
  batch: ReviewItem[],
  provider: AiProvider,
  deadline: number,
  keep: (judged: Judged[]) => Promise<void>,
): Promise<void> {
  const first = readJudgments(batch, await ask(ownerId, askJudge(batch), provider, deadline));
  const judged = batch.flatMap((item, i): Judged[] => (first[i] ? [{ item, judgment: first[i] }] : []));
  const accused = judged.filter(({ judgment }) => judgment.verdict === "contradicted");
  await keep(judged.filter((entry) => !accused.includes(entry)));
  if (accused.length === 0) return;
  const defended = readDefence(
    accused.map(({ judgment }) => judgment),
    await ask(ownerId, askDefender(accused), provider, deadline),
  );
  await keep(accused.flatMap(({ item }, i): Judged[] => (defended[i] ? [{ item, judgment: defended[i] }] : [])));
}

async function ask<T extends z.ZodType>(ownerId: string, question: Question<T>, provider: AiProvider, deadline: number): Promise<z.infer<T>> {
  const estimate = estimateTokens(question);
  if (estimate > MAX_REQUEST_TOKENS) throw new AiError("TOO_LARGE");
  for (let waits = 0; ; waits++) {
    const timeLeft = deadline - Date.now();
    if (timeLeft <= 0) throw new AiError("UNAVAILABLE");
    const reservation = await reserve(ownerId, estimate);
    if (!reservation) throw new AiError("RATE_LIMITED");
    try {
      const signal = AbortSignal.timeout(Math.min(timeLeft, REQUEST_TIMEOUT_MS));
      const { answer, tokens } = await provider.ask(question, { maxOutputTokens: MAX_OUTPUT_TOKENS, signal });
      await settle(reservation, tokens);
      return answer;
    } catch (error) {
      if (!(error instanceof AiError) || (error.reason !== "RATE_LIMITED" && error.reason !== "TOO_LARGE")) throw error;
      await settle(reservation, null);
      const pause = error.retryAfterMs;
      if (pause === undefined || waits === MAX_WAITS || Date.now() + pause >= deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }
}
