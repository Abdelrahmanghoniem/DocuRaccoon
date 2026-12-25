import type { CaseClaim } from "@/case/claim";

/** Stores an answer, or takes it back. Gives the problem in words when that did not work. */
export async function saveAnswer(claimId: string, answer: CaseClaim["answer"]): Promise<string | undefined> {
  try {
    const response = await fetch(`/api/claims/${claimId}/answer`, {
      method: answer ? "PUT" : "DELETE",
      body: answer ? JSON.stringify({ answer }) : undefined,
    });
    if (response.ok) return undefined;
    const body = await response.json();
    return body.error?.message ?? "Something went wrong.";
  } catch {
    return "We could not reach the server. Check your connection and try again.";
  }
}
