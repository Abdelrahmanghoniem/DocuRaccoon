import type { NextFunction, Request, Response } from "express";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;
const hits = new Map<string, number[]>();

export function rateLimit(request: Request, response: Response, next: NextFunction) {
  const now = Date.now();
  const recent = (hits.get(request.ip!) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return response.status(429).end();
  hits.set(request.ip!, [...recent, now]);
  next();
}
