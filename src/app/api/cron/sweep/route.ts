import { createHash, timingSafeEqual } from "node:crypto";
import { respond } from "@/server/api/respond";
import { errors } from "@/server/errors";
import { sweepJobs } from "@/server/jobs/advance";

export const maxDuration = 300;

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Daily recovery of abandoned jobs. Vercel sends CRON_SECRET as a bearer token; without one, nobody may call this. */
export function GET(request: Request) {
  return respond(async () => {
    const secret = process.env.CRON_SECRET;
    const received = request.headers.get("authorization") ?? "";
    if (!secret || !timingSafeEqual(digest(received), digest(`Bearer ${secret}`))) throw errors.unauthenticated();
    return Response.json({ jobs: await sweepJobs() });
  });
}
