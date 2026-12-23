import type { NextRequest } from "next/server";
import { requireUser } from "@/server/auth/session";
import { errors } from "@/server/errors";
import { completeConnection } from "@/server/github/connection";
import { ATTEMPT_COOKIE, attemptCookieOptions, redirectToRepositories } from "@/server/github/http";
import { matchAttempt } from "@/server/github/oauth";

export async function GET(request: NextRequest) {
  const response = await connect(request).then(() => redirectToRepositories(), redirectToRepositories);
  response.cookies.set(ATTEMPT_COOKIE, "", { ...attemptCookieOptions(), maxAge: 0 });
  return response;
}

async function connect(request: NextRequest): Promise<void> {
  const user = await requireUser();
  const { searchParams } = request.nextUrl;
  const attempt = matchAttempt(request.cookies.get(ATTEMPT_COOKIE)?.value, user.id, searchParams.get("state"));
  const code = searchParams.get("code");
  if (!attempt || !code) throw errors.invalidRequest("This GitHub connection was not started here.");
  await completeConnection(attempt, code);
}
