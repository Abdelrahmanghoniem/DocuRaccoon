"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const POLL_MS = 2_500;
/** One call can last as long as the run itself, so what the page shows is refreshed apart from it. */
const REFRESH_MS = 5_000;
/** The first call starts the run, and the page should say so soon. */
const FIRST_REFRESH_MS = 1_200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Props {
  id: string;
  openedAt: string;
}

/** Keeps the run moving while the page is open: each call resumes it if its worker stopped. */
export function Follow({ id, openedAt }: Props) {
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

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh();
    };
    const first = setTimeout(refresh, FIRST_REFRESH_MS);
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [router]);

  return (
    <div className="follow">
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <p className="muted">
        Most cases take seconds, or a few minutes when the AI has much to read. You can leave and come back.{" "}
        <Elapsed since={openedAt} />
      </p>
    </div>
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
