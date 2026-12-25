import "server-only";
import { auth } from "@clerk/nextjs/server";
import { errors } from "../errors";
import { ensureUser } from "./users";

/** The signed-in user, from the verified session. The only source of an ownerId. For API routes and services. */
export async function requireUser(): Promise<{ id: string }> {
  const { userId } = await auth();
  if (!userId) throw errors.unauthenticated();
  return ensureUser(userId);
}

/** Only for what a public page shows, such as "Log in" or "Log out". Never a reason to give out data. */
export const isLoggedIn = async (): Promise<boolean> => Boolean((await auth()).userId);

/** Same, for pages: signed-out visitors go to sign-in. Call it in every private page, not only in the layout. */
export async function requirePageUser(): Promise<{ id: string }> {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();
  return ensureUser(userId);
}
