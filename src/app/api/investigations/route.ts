import { after } from "next/server";
import { z } from "zod";
import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { errors } from "@/server/errors";
import { openInvestigation } from "@/server/investigations/service";
import { advanceInvestigation, aiDeadlineFromNow } from "@/server/jobs/advance";

export const maxDuration = 300;

const bodySchema = z.object({ githubId: z.string().regex(/^\d{1,20}$/) });

export function POST(request: Request) {
  const aiDeadline = aiDeadlineFromNow();
  return respond(async () => {
    const user = await requireUser();
    const body = bodySchema.safeParse(await request.json().catch(() => undefined));
    if (!body.success) throw errors.invalidRequest("Choose a repository.");
    const { id } = await openInvestigation(user.id, body.data.githubId);
    after(() => advanceInvestigation(user.id, id, aiDeadline));
    return Response.json({ id }, { status: 202 });
  });
}
