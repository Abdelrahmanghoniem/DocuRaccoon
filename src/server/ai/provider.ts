import "server-only";
import type { z } from "zod";
import type { Question } from "@/engine/judgment";

/** Everything the app needs from an AI service. A second provider only has to implement this. */
export interface AiProvider {
  /** Shown with results and part of the cache key. */
  model: string;
  ask<T extends z.ZodType>(question: Question<T>, options: { maxOutputTokens: number; signal: AbortSignal }): Promise<Answer<z.infer<T>>>;
}

export interface Answer<T> {
  answer: T;
  tokens: number;
}

export class AiError extends Error {
  constructor(
    readonly reason: "RATE_LIMITED" | "UNAVAILABLE" | "TOO_LARGE" | "INVALID_ANSWER",
    readonly retryAfterMs?: number,
  ) {
    super(reason);
    this.name = "AiError";
  }
}
