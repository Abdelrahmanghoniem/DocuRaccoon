"use client";

import { useState } from "react";
import type { CaseClaim } from "@/case/claim";
import { FIX_LIMIT, fixList } from "@/case/fix-list";
import { PLAIN } from "@/case/plain";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import { titleOf, type Source } from "./EvidenceView";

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

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ text, isDone: true });
    } catch {
      setCopied({ text, isDone: false });
    }
  }

  return (
    <section className="panel fixes" id="fix-list" aria-labelledby="fix-list-title">
      <div className="toolbar">
        <h2 id="fix-list-title">Your fix list ({claims.length})</h2>
        <button type="button" className="button button-small" onClick={copy}>
          Copy as checklist
        </button>
      </div>
      <p role="status" className={result && !result.isDone ? "problem" : "muted"}>
        {result?.isDone && "Copied. Paste it into a GitHub issue."}
        {result && !result.isDone && "Your browser did not allow copying. Select the list and copy it by hand."}
      </p>
      {isPractice && <p className="muted">This is the sample case, so your answers are not saved.</p>}
      {claims.length >= FIX_LIMIT && <p className="muted">This shows the first {FIX_LIMIT}. The downloaded report lists every contradiction.</p>}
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
