import "server-only";
import { NextResponse } from "next/server";
import { AppError } from "../errors";
import { githubConfig } from "./config";

export const ATTEMPT_COOKIE = "docuraccoon_github";

/** Lax, because a strict cookie is not sent when GitHub redirects back to us. */
export const attemptCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: githubConfig().APP_URL.startsWith("https:"),
  path: "/api/github",
  maxAge: 600,
});

/** Browsers, not scripts, open the connect routes, so problems lead back to a page instead of JSON. */
export function redirectToRepositories(problem?: unknown): NextResponse {
  const url = new URL("/repositories", githubConfig().APP_URL);
  if (problem !== undefined) {
    if (!(problem instanceof AppError)) console.error("GitHub connection failed", problem);
    url.searchParams.set("problem", "connect");
  }
  return NextResponse.redirect(url);
}
