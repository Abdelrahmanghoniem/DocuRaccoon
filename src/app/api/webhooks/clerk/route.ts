import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { respond } from "@/server/api/respond";
import { deleteUser } from "@/server/auth/delete-user";
import { errors } from "@/server/errors";

export const maxDuration = 60;

/** Clerk reports deleted accounts here. The signature is the only proof of who is calling, so it comes first. */
export function POST(request: NextRequest) {
  return respond(async () => {
    const event = await readVerified(request);
    if (event.type === "user.deleted" && event.data.id) await deleteUser(event.data.id);
    return new Response(null, { status: 204 });
  });
}

async function readVerified(request: NextRequest) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!signingSecret) {
    console.error("A Clerk webhook was refused: CLERK_WEBHOOK_SIGNING_SECRET is not set.");
    throw errors.unauthenticated();
  }
  try {
    return await verifyWebhook(request, { signingSecret });
  } catch {
    throw errors.unauthenticated();
  }
}
