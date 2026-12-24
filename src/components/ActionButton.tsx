"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Props {
  children: string;
  busyLabel: string;
  url: string;
  method: "POST" | "DELETE";
  body?: unknown;
  /** Where to go with the id the server returns. Without it, the page refreshes. */
  openCase?: boolean;
  isPrimary?: boolean;
  /** Id of the element that takes the focus on success, for a button that disappears with what it acted on. */
  focusAfter?: string;
  /** Says what the button acts on when its text alone does not, for screen readers. */
  label?: string;
}

/** Calls one of our API routes and shows its error next to the button. */
export function ActionButton({ children, busyLabel, url, method, body, openCase, isPrimary, focusAfter, label }: Props) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function run() {
    setIsBusy(true);
    setProblem(undefined);
    try {
      const response = await fetch(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok) setProblem(result.error?.message ?? "Something went wrong.");
      else if (openCase) return router.push(`/cases/${result.id}`);
      else {
        if (focusAfter) document.getElementById(focusAfter)?.focus();
        router.refresh();
      }
    } catch {
      setProblem("We could not reach the server. Check your connection and try again.");
    }
    setIsBusy(false);
  }

  return (
    <div className="action">
      <button type="button" className={isPrimary ? "button button-primary" : "button button-quiet"} onClick={run} disabled={isBusy} aria-label={label}>
        {isBusy ? busyLabel : children}
      </button>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
