import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { errors } from "../errors";
import { githubConfig } from "./config";

export interface Tokens {
  accessToken: string;
  accessTokenExpiresAt: Date | null;
  refreshToken: string | null;
}

const attemptSchema = z.object({ ownerId: z.string(), state: z.string(), verifier: z.string() });
export type Attempt = z.infer<typeof attemptSchema>;

export const callbackUrl = () => new URL("/api/github/callback", githubConfig().APP_URL).toString();

/** Starts a connection. The attempt is kept in the browser's cookie and must come back with GitHub's answer. */
export function beginAuthorization(ownerId: string): { url: string; attempt: Attempt } {
  const attempt = { ownerId, state: randomBytes(32).toString("base64url"), verifier: randomBytes(32).toString("base64url") };
  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: githubConfig().GITHUB_APP_CLIENT_ID,
    redirect_uri: callbackUrl(),
    state: attempt.state,
    code_challenge: createHash("sha256").update(attempt.verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return { url: url.toString(), attempt };
}

/** The attempt from the cookie, if it was started by this user and matches the state GitHub returned. */
export function matchAttempt(cookie: string | undefined, ownerId: string, state: string | null): Attempt | undefined {
  if (!cookie || !state) return undefined;
  try {
    const attempt = attemptSchema.parse(JSON.parse(cookie));
    const [expected, received] = [attempt.state, state].map((value) => createHash("sha256").update(value).digest());
    return attempt.ownerId === ownerId && timingSafeEqual(expected!, received!) ? attempt : undefined;
  } catch {
    return undefined;
  }
}

export const exchangeCode = (code: string, verifier: string) =>
  requestTokens({ code, code_verifier: verifier, redirect_uri: callbackUrl() });

export const refreshTokens = (refreshToken: string) =>
  requestTokens({ grant_type: "refresh_token", refresh_token: refreshToken });

const responseSchema = z.union([
  z.object({ access_token: z.string(), expires_in: z.number().optional(), refresh_token: z.string().optional() }),
  z.object({ error: z.string() }),
]);
const EXPIRED = new Set(["bad_refresh_token", "bad_verification_code"]);

async function requestTokens(parameters: Record<string, string>): Promise<Tokens> {
  const { GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET } = githubConfig();
  let body: unknown;
  try {
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: GITHUB_APP_CLIENT_ID, client_secret: GITHUB_APP_CLIENT_SECRET, ...parameters }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    body = await response.json();
  } catch {
    throw errors.githubUnavailable();
  }
  // GitHub reports failures in the body, with status 200.
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw errors.githubUnavailable();
  if ("error" in parsed.data) {
    if (EXPIRED.has(parsed.data.error)) throw errors.githubNotConnected();
    throw new Error(`GitHub refused the token request: ${parsed.data.error}`);
  }
  const { access_token, expires_in, refresh_token } = parsed.data;
  return {
    accessToken: access_token,
    accessTokenExpiresAt: expires_in ? new Date(Date.now() + expires_in * 1000) : null,
    refreshToken: refresh_token ?? null,
  };
}

/** Withdraws the user's authorization at GitHub. Best effort: the token may already be invalid. */
export async function revokeAuthorization(accessToken: string): Promise<void> {
  const { GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET } = githubConfig();
  const credentials = Buffer.from(`${GITHUB_APP_CLIENT_ID}:${GITHUB_APP_CLIENT_SECRET}`).toString("base64");
  await fetch(`https://api.github.com/applications/${GITHUB_APP_CLIENT_ID}/grant`, {
    method: "DELETE",
    headers: { Accept: "application/vnd.github+json", Authorization: `Basic ${credentials}`, "User-Agent": "DocuRaccoon" },
    body: JSON.stringify({ access_token: accessToken }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}
