"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { verificationOf } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { fixList } from "@/case/fix-list";
import { PLAIN } from "@/case/plain";
import { scoreOf } from "@/case/score";
import { SeverityTag, VerificationBadge } from "@/components/case/Badges";
import { Comparison, titleOf, type Source } from "@/components/case/EvidenceView";
import { LinkPending } from "@/components/LinkPending";
import { count } from "@/count";
import { lineLabel, sourceUrl } from "@/server/investigations/source-url";
import { ABOUT_A_MISTAKE } from "./AnswerPicker";
import { saveAnswer } from "./save-answer";
import { showStamp } from "./stamp";

type Answer = NonNullable<CaseClaim["answer"]>;

interface Props {
  claims: CaseClaim[];
  source: Source;
  /** Where the list of all findings is. */
  backTo: string;
  /** The sample case has nobody to remember answers for. */
  isPractice?: boolean;
}

const isOpen = ({ outcome, answer }: CaseClaim) => outcome === "CONTRADICTED" && !answer;
const idsOf = (claims: CaseClaim[]) => claims.map(({ id }) => id);

/** One contradiction at a time, one question, three buttons. */
export function ReviewFlow({ claims: loaded, source, backTo, isPractice = false }: Props) {
  const [claims, setClaims] = useState(loaded);
  const [queue, setQueue] = useState(() => idsOf(loaded.filter(isOpen)));
  const [position, setPosition] = useState(0);
  const [isBack, setIsBack] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const top = useRef<HTMLHeadingElement>(null);

  function goTo(next: number) {
    setIsBack(next < position);
    setPosition(next);
    setProblem(undefined);
    // After the next one is on the page: read it from its title, not from where the last one was left.
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      top.current?.focus({ preventScroll: true });
    });
  }
  function start(ids: string[]) {
    setQueue(ids);
    goTo(0);
  }

  const claim = claims.find(({ id }) => id === queue[position]);
  if (!claim) {
    return <Done claims={claims} source={source} backTo={backTo} isPractice={isPractice} titleRef={top} onStart={start} />;
  }

  async function answer(value: Answer) {
    setIsBusy(true);
    const failure = isPractice ? undefined : await saveAnswer(claim!.id, value);
    if (failure) {
      setIsBusy(false);
      return setProblem(failure);
    }
    setClaims((all) => all.map((item) => (item.id === claim!.id ? { ...item, answer: value } : item)));
    await showStamp();
    setIsBusy(false);
    goTo(position + 1);
  }

  const { finding, kind } = claim;
  return (
    <div className="review">
      <div className="review-progress">
        <p>
          {position + 1} of {queue.length}
        </p>
        <progress value={position} max={queue.length} aria-label="Reviewed" />
        <Link href={backTo}>
          Stop here
          <LinkPending />
        </Link>
      </div>
      <article className="review-card" key={claim.id} data-back={isBack || undefined} data-stamping={isBusy || undefined}>
        <header>
          <p className="badges">
            {verificationOf(claim) === "ai" && <VerificationBadge by="ai" />}
            {finding && <SeverityTag severity={finding.severity} />}
          </p>
          <h1 ref={top} tabIndex={-1}>
            {titleOf(claim)}
          </h1>
          <p className="review-lead">
            {verificationOf(claim) === "ai" && finding?.explanation} {PLAIN[kind].matters}
          </p>
        </header>
        <Comparison claim={claim} source={source} />
        <dl className="facts">
          <div>
            <dt>How to fix it</dt>
            <dd>{PLAIN[kind].fix}</dd>
          </div>
        </dl>
      </article>
      <div className="review-bar" role="group" aria-label={ABOUT_A_MISTAKE.question}>
        <p>{ABOUT_A_MISTAKE.question}</p>
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        <div className="review-buttons">
          {ABOUT_A_MISTAKE.options.map(([value, text]) => (
            <button key={value} type="button" className="button" aria-pressed={claim.answer === value} disabled={isBusy} onClick={() => answer(value)}>
              {text}
            </button>
          ))}
          <button type="button" className="button button-text" disabled={isBusy} onClick={() => goTo(position + 1)}>
            Not sure, skip
          </button>
          {position > 0 && (
            <button type="button" className="button button-text" disabled={isBusy} onClick={() => goTo(position - 1)}>
              Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface DoneProps extends Required<Pick<Props, "claims" | "source" | "backTo" | "isPractice">> {
  titleRef: React.Ref<HTMLHeadingElement>;
  onStart: (ids: string[]) => void;
}

/** What came out of the review: a list to work through. */
function Done({ claims, source, backTo, isPractice, titleRef, onStart }: DoneProps) {
  const [copied, setCopied] = useState<"yes" | "no">();
  const contradictions = claims.filter(({ outcome }) => outcome === "CONTRADICTED");
  const toFix = claims.filter(({ answer }) => answer === "DOCS_WRONG");
  const open = contradictions.filter(isOpen);
  const { rule, ai } = scoreOf(contradictions);
  const [right, total] = [rule.right + ai.right, rule.total + ai.total];

  async function copy() {
    try {
      await navigator.clipboard.writeText(fixList(toFix));
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }

  return (
    <div className="review review-done">
      <header>
        <Image src={`/raccoon/${toFix.length > 0 ? "found" : "nothing"}.webp`} alt="" width={160} height={120} unoptimized />
        <div>
          <h1 ref={titleRef} tabIndex={-1}>
            {contradictions.length + toFix.length === 0 ? "Nothing to review" : open.length > 0 ? `${open.length} still open` : "All reviewed"}
          </h1>
          <p className="review-lead">
            {contradictions.length + toFix.length === 0
              ? "No contradictions were found in this case."
              : `${count(toFix.length, "mistake")} to fix, ${count(total - right, "false alarm")}.`}
            {total > 0 && ` DocuRaccoon was right about ${right} of the ${total} you answered.`}
          </p>
          {isPractice && <p className="muted">This is the sample case, so your answers are not saved.</p>}
        </div>
      </header>
      {toFix.length > 0 && (
        <section className="panel" aria-labelledby="fix-list">
          <div className="toolbar">
            <h2 id="fix-list">Your fix list</h2>
            <button type="button" className="button button-small" onClick={copy}>
              Copy as checklist
            </button>
          </div>
          <p role="status" className={copied === "no" ? "problem" : "muted"}>
            {copied === "yes" && "Copied. Paste it into a GitHub issue."}
            {copied === "no" && "Your browser did not allow copying. Select the list and copy it by hand."}
          </p>
          <ol className="fix-list">
            {toFix.map((claim) => (
              <li key={claim.id}>
                <h3>{titleOf(claim)}</h3>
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
      )}
      <div className="actions">
        {open.length > 0 && (
          <button type="button" className="button button-primary" onClick={() => onStart(idsOf(open))}>
            Review the {open.length} still open
          </button>
        )}
        <Link className={open.length > 0 ? "button" : "button button-primary"} href={backTo}>
          Back to all findings
          <LinkPending />
        </Link>
        {contradictions.length > open.length && (
          <button type="button" className="button button-text" onClick={() => onStart(idsOf(contradictions))}>
            Change my answers
          </button>
        )}
      </div>
    </div>
  );
}
