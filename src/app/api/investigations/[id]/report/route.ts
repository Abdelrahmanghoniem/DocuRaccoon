import { respond } from "@/server/api/respond";
import { requireUser } from "@/server/auth/session";
import { errors } from "@/server/errors";
import { getReport } from "@/server/investigations/case-file";
import { reportFileName, toMarkdown } from "@/server/investigations/report";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return respond(async () => {
    const user = await requireUser();
    const report = await getReport(user.id, (await params).id);
    if (report.status !== "SUCCEEDED" && report.status !== "PARTIAL") throw errors.caseNotFinished();
    return new Response(toMarkdown(report), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${reportFileName(report)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  });
}
