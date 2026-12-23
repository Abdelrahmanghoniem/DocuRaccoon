import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { getInvestigationStatus } from "@/server/investigations/service";
import { advanceInvestigation, aiDeadlineFromNow } from "@/server/jobs/advance";

export const maxDuration = 300;

/** Called while the case page is open. Resumes an interrupted run and reports the status. */
export function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const aiDeadline = aiDeadlineFromNow();
  return respond(async () => {
    const user = await requireUser();
    const { id } = await params;
    await advanceInvestigation(user.id, id, aiDeadline);
    return Response.json({ status: await getInvestigationStatus(user.id, id) });
  });
}
