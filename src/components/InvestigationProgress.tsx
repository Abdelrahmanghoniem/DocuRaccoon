"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const POLL_MS = 2_500;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Props {
  id: string;
  isQueued: boolean;
  openedAt: string;
}

/** Keeps the run moving while the page is open: each call resumes it if its worker stopped. */
export function InvestigationProgress({ id, isQueued, openedAt }: Props) {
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
    <section className="sheet working">
      <h2>{isQueued ? "Putting on the hat" : "Going through the bins"}</h2>
      <p aria-live="polite">{problem ?? "Reading the docs and the code. Most cases take seconds; a few minutes when the AI has much to review."}</p>
      <p className="muted">
        You can leave this page and come back. <Elapsed since={openedAt} />
      </p>
    </section>
  );
}

function Elapsed({ since }: { since: string }) {
  const [seconds, setSeconds] = useState<number>();
  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [since]);
  if (seconds === undefined) return null;
  const minutes = Math.floor(seconds / 60);
  return (
    <span className="working-time">
      Case opened {minutes > 0 && `${minutes} min `}
      {seconds % 60} s ago.
    </span>
  );
}
