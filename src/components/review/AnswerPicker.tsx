"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CaseClaim } from "@/case/claim";
import { saveAnswer } from "./save-answer";

type Answer = NonNullable<CaseClaim["answer"]>;

export const ABOUT_A_MISTAKE = {
  question: "Is this a real mistake?",
  options: [
    ["DOCS_WRONG", "Yes, needs fixing"],
    ["DOCS_RIGHT", "No, false alarm"],
  ],
} as const;
const ABOUT_THE_DOCS = {
  question: "What do you say?",
  options: [
    ["DOCS_RIGHT", "The docs are right"],
    ["DOCS_WRONG", "The docs are wrong"],
  ],
} as const;

/** Lets the user correct a result. Choosing the same answer again takes it back. */
export function AnswerPicker({ claim, focusAfter }: { claim: CaseClaim; focusAfter: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Answer>();
  const [problem, setProblem] = useState<string>();
  const isContradiction = claim.outcome === "CONTRADICTED";
  const { question, options } = isContradiction ? ABOUT_A_MISTAKE : ABOUT_THE_DOCS;

  async function choose(answer: Answer) {
    setBusy(answer);
    const next = claim.answer === answer ? null : answer;
    const failure = await saveAnswer(claim.id, next);
    setProblem(failure);
    setBusy(undefined);
    if (failure) return;
    // A false alarm moves to another list, and its buttons go with it.
    if (isContradiction && (claim.answer === "DOCS_RIGHT") !== (next === "DOCS_RIGHT")) document.getElementById(focusAfter)?.focus();
    router.refresh();
  }

  return (
    <div className="answer" role="group" aria-label={question}>
      <p>{question}</p>
      <div className="actions">
        {options.map(([answer, text]) => (
          <button
            key={answer}
            type="button"
            className="button button-small"
            aria-pressed={claim.answer === answer}
            disabled={busy !== undefined}
            onClick={() => choose(answer)}
          >
            {text}
          </button>
        ))}
      </div>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <p className="muted">
        {isContradiction
          ? "Remembered for this repository until the docs or the code change."
          : "Kept with this case. The result above stays as it was found."}
      </p>
    </div>
  );
}
