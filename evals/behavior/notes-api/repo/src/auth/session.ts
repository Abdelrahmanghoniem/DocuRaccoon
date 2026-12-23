import { randomBytes } from "node:crypto";
import type { Response } from "express";
import { store } from "../lib/store";

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

export async function createSession(response: Response, userId: string) {
  const token = randomBytes(32).toString("hex");
  await store.sessions.insert({ token, userId, expiresAt: Date.now() + SESSION_TTL_MS });
  response.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax" });
}

/** Extends the session on every request, so only inactive sessions expire. */
export async function touchSession(token: string) {
  await store.sessions.update(token, { expiresAt: Date.now() + SESSION_TTL_MS });
}
