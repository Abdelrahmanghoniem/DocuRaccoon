"use client";

import Link from "next/link";
import { useState } from "react";
import { classificationOf, verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { ResultBadge, ResultIcon, VerificationBadge } from "@/components/case/Badges";
import { CodeSide, type Source } from "@/components/case/EvidenceView";
import { LinkPending } from "@/components/LinkPending";
import { Companion } from "@/components/raccoon/Companion";
import type { HomeLine } from "@/demo/home-lines";

const FIRST = 7;

/** The sample README, one line at a time: the visitor picks a line and the code answers. The raccoon follows. */
export function QuestionReadme({ lines, source }: { lines: HomeLine[]; source: Source }) {
  const [chosen, setChosen] = useState(FIRST);
  const { claim } = lines.find(({ line }) => line === chosen) ?? lines[0]!;
  const isWrong = claim.outcome === "CONTRADICTED";
  return (
    <>
      <Companion mood={isWrong ? "found" : "nothing"} line={isWrong ? "The code says otherwise." : "This line checks out."} />
      <section className="question panel" aria-labelledby="question">
        <h2 id="question">Question this README</h2>
        <p className="muted">Pick a line and see what the code says.</p>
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
        <p className="question-more">
          <Link href="/demo">
            See the whole sample case
            <LinkPending />
          </Link>
        </p>
      </section>
    </>
  );
}

/** Stands right after its line, so it is read there. On wide screens the styles move it below the lines. */
function Answer({ claim, source }: { claim: CaseClaim; source: Source }) {
  const result = classificationOf(claim);
  return (
    <div className="question-answer" data-result={result}>
      <p className="badges">
        <ResultBadge result={result} />
        <VerificationBadge by={verificationOf(claim)} />
      </p>
      {claim.finding && <h3>{claim.finding.title}</h3>}
      <CodeSide claim={claim} source={source} limit={1} />
    </div>
  );
}
