"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { CaseClaim } from "@/case/claim";
import { FIX_LIMIT, fixList } from "@/case/fix-list";
import { PLAIN, titleOf } from "@/case/plain";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import type { Source } from "./EvidenceView";

/** Comes with an animation library, so it loads when there is a list to copy. */
const CopyButton = dynamic(() => import("@/vendor/beui/copy-button").then((module) => module.CopyButton));

interface Props {
  claims: CaseClaim[];
  source: Source;
  isPractice: boolean;
}

/** Everything the user confirmed as wrong in this case, ready for an issue. */
export function FixList({ claims, source, isPractice }: Props) {
  // What was copied, so the message goes away when the list changes.
  const [copied, setCopied] = useState<{ text: string; isDone: boolean }>();
  const text = fixList(claims);
  const result = copied?.text === text ? copied : undefined;

  return (
    <section className="panel fixes" id="fix-list" aria-labelledby="fix-list-title">
      <div className="toolbar">
        <h2 id="fix-list-title">Your fix list ({claims.length})</h2>
        <CopyButton
          value={text}
          showLabel
          labels={{ copy: "Copy as checklist" }}
          onCopy={() => setCopied({ text, isDone: true })}
          onCopyFail={() => setCopied({ text, isDone: false })}
          className="copy-list"
        />
      </div>
      <p role="status" className={result && !result.isDone ? "problem" : "muted"}>
        {result?.isDone && "Copied. Paste it into a GitHub issue."}
        {result && !result.isDone && "Your browser did not allow copying. Select the list and copy it by hand."}
      </p>
      {isPractice && <p className="muted">This is an example, so your answers are not saved.</p>}
      {claims.length >= FIX_LIMIT && <p className="muted">This shows the first {FIX_LIMIT}. The downloaded report lists every mismatch.</p>}
      <ol className="fix-list">
        {claims.map((claim) => (
          <li key={claim.id}>
            <h3 className={claim.finding ? undefined : "mono"}>{titleOf(claim)}</h3>
            <p>{PLAIN[claim.kind].fix}</p>
            <a
              className="mono"
              href={sourceUrl(source, `${source.folder ?? ""}${claim.path}`, claim.startLine, claim.endLine)}
              target="_blank"
              rel="noreferrer"
            >
              {lineLabel(claim.path, claim.startLine, claim.endLine)}
              <span className="visually-hidden"> on GitHub, opens in a new tab</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
