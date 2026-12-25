"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThinkingOrb } from "@/vendor/libraries-dev/thinking-orb";

const POLL_MS = 2_500;
/** One call can last as long as the run itself, so what the page shows is refreshed apart from it. */
const REFRESH_MS = 5_000;
/** The rules take seconds, so while there is nothing to read yet, look more often. */
const EAGER_REFRESH_MS = 1_200;
const EAGER_FOR_MS = 30_000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Props {
  id: string;
  /** Whether the results of the rules are on the page already. */
  hasResults?: boolean;
  /** Whether an AI reads the prose in this case. */
  readsProse?: boolean;
}

/** Keeps the run moving while the page is open: each call resumes it if its worker stopped. */
export function Follow({ id, hasResults = false, readsProse = false }: Props) {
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
          if (response.status < 500 && !response.ok) return setProblem(body.error?.message ?? "This check is not available.");
          if (response.ok && body.status !== "QUEUED" && body.status !== "RUNNING") return router.refresh();
          setProblem(undefined);
        } catch {
          if (isActive) setProblem("We lost the connection. The check goes on, and we will keep trying to reach it.");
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
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const isEager = !hasResults && Date.now() - start < EAGER_FOR_MS;
      timer = setTimeout(() => {
        if (!document.hidden) router.refresh();
        schedule();
      }, isEager ? EAGER_REFRESH_MS : REFRESH_MS);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [router, hasResults]);

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      {hasResults && (
        <p className="still-reading" role="status">
          <ThinkingOrb state={readsProse ? "searching" : "working"} size={20} theme="light" aria-hidden="true" />
          {readsProse ? "These results are ready to read. The AI is still going through the rest, and what it finds shows up here." : "Finishing up."}
        </p>
      )}
    </>
  );
}

export function Elapsed({ since }: { since: string }) {
  const [seconds, setSeconds] = useState<number>();
  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [since]);
  if (seconds === undefined) return null;
  const minutes = Math.floor(seconds / 60);
  return (
    <span>
      {minutes > 0 && `${minutes} min `}
      {seconds % 60} s so far.
    </span>
  );
}
