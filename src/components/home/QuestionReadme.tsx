"use client";

import { useState } from "react";
import { classificationOf, verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { headlineOf } from "@/case/plain";
import { ResultBadge, ResultIcon, VerificationBadge } from "@/components/case/Badges";
import { CodeSide, type Source } from "@/components/case/EvidenceView";
import type { HomeLine } from "@/demo/home-lines";

const FIRST = 7;

/** The README of the example, one line at a time: the visitor picks a line and the code answers. */
export function QuestionReadme({ lines, source }: { lines: HomeLine[]; source: Source }) {
  const [chosen, setChosen] = useState(FIRST);
  const { claim } = lines.find(({ line }) => line === chosen) ?? lines[0]!;
  return (
    <div className="question">
      <ol className="question-lines">
        {lines.map(({ line, claim: item }) => {
          const isChosen = item === claim;
          return (
            <li key={line}>
              <button type="button" className="question-line" aria-expanded={isChosen} onClick={() => setChosen(line)}>
                <span className="line-number" data-line={line} />
                <span className="mono">{item.text.replace(/\s+/g, " ").trim()}</span>
                <ResultIcon result={classificationOf(item)} />
              </button>
              {isChosen && <Answer claim={item} source={source} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Stands right after its line, so it is read there. On wide screens the styles move it beside the lines. */
function Answer({ claim, source }: { claim: CaseClaim; source: Source }) {
  const result = classificationOf(claim);
  return (
    <div className="question-answer" data-result={result}>
      <p className="badges">
        <ResultBadge result={result} />
        <VerificationBadge by={verificationOf(claim)} />
      </p>
      <h3>{result === "contradicted" ? headlineOf(claim) : "The guide is right about this."}</h3>
      {claim.finding && <p>{claim.finding.explanation}</p>}
      <CodeSide claim={claim} source={source} limit={1} />
    </div>
  );
}
