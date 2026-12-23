"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const POLL_MS = 2_500;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Keeps the run moving while the page is open: each call resumes it if its worker stopped. */
export function InvestigationProgress({ id }: { id: string }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let isActive = true;
    async function follow() {
      while (isActive) {
        try {
          const response = await fetch(`/api/investigations/${id}/advance`, { method: "POST" });
          const body = await response.json();
          if (!isActive) return;
          if (response.status < 500 && !response.ok) return setProblem(body.error?.message ?? "This case is not available.");
          if (response.ok && body.status !== "QUEUED" && body.status !== "RUNNING") return router.refresh();
          setProblem(undefined);
        } catch {
          if (isActive) setProblem("We lost the connection. The investigation goes on; we will keep checking.");
        }
        await wait(POLL_MS);
      }
    }
    void follow();
    return () => {
      isActive = false;
    };
  }, [id, router]);

  return (
    <section className="panel" aria-live="polite">
      <h2>Going through the bins</h2>
      <p className="muted">{problem ?? "Reading the docs and the code. This can take a few minutes when the AI has much to review. You can leave this page and come back."}</p>
    </section>
  );
}
