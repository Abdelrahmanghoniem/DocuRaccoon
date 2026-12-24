"use client";

import { useState } from "react";
import type { CaseClaim } from "@/case/claim";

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

interface PickerProps {
  claim: CaseClaim;
  /** Stores the answer, or takes it back. Gives the problem in words when that did not work. */
  onAnswer: (answer: Answer | null) => Promise<string | undefined>;
}

/** Lets the user correct a result. Choosing the same answer again takes it back. */
export function AnswerPicker({ claim, onAnswer }: PickerProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const { question, options } = claim.outcome === "CONTRADICTED" ? ABOUT_A_MISTAKE : ABOUT_THE_DOCS;

  async function choose(answer: Answer) {
    setIsBusy(true);
    setProblem(await onAnswer(claim.answer === answer ? null : answer));
    setIsBusy(false);
  }

  return (
    <div className="answer" role="group" aria-label={question}>
      <p>{question}</p>
      <div className="actions">
        {options.map(([answer, text]) => (
          <button key={answer} type="button" className="button" aria-pressed={claim.answer === answer} disabled={isBusy} onClick={() => choose(answer)}>
            {text}
          </button>
        ))}
      </div>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
