import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/Transitions";
import { ReviewFlow } from "@/components/review/ReviewFlow";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { getInvestigation, listToReview, REVIEW_LIMIT } from "@/server/investigations/case-file";

export const metadata: Metadata = { title: "Review" };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const investigation = await getInvestigation(user.id, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const { hasResults, repository, commitSha } = investigation;
  if (!hasResults) notFound();
  const claims = await listToReview(user.id, id);
  return (
    <PageTransition>
      <div className="page" data-scene="dawn">
        <p className="muted">{repository.fullName}</p>
        {claims.length === REVIEW_LIMIT && <p className="notice">This shows the first {REVIEW_LIMIT}. Open the review again for the rest.</p>}
        <ReviewFlow claims={claims} source={{ fullName: repository.fullName, commitSha }} backTo={`/cases/${id}`} />
      </div>
    </PageTransition>
  );
}
