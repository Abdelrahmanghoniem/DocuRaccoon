import { NextResponse } from "next/server";
import { requireUser } from "@/server/auth/session";
import { ATTEMPT_COOKIE, attemptCookieOptions, redirectToRepositories } from "@/server/github/http";
import { beginAuthorization } from "@/server/github/oauth";

export async function GET() {
  try {
    const user = await requireUser();
    const { url, attempt } = beginAuthorization(user.id);
    const response = NextResponse.redirect(url);
    response.cookies.set(ATTEMPT_COOKIE, JSON.stringify(attempt), attemptCookieOptions());
    return response;
  } catch (error) {
    return redirectToRepositories(error);
  }
}
