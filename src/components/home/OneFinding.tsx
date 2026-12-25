"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { CaseClaim } from "@/case/claim";
import { CodeSide, type Source } from "@/components/case/EvidenceView";

const READERS = [
  { id: "hr", name: "Anyone", hint: "What does it mean?" },
  { id: "qa", name: "Testers", hint: "How do I see it happen?" },
  { id: "dev", name: "Developers", hint: "Where do I fix it?" },
] as const;

/** The same mismatch, told to three people: what it means, how to see it, where to fix it. */
export function OneFinding({ claim, source }: { claim: CaseClaim; source: Source }) {
  const [chosen, setChosen] = useState(0);
  const reader = READERS[chosen]!;
  const tabs = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);

  // The pill slides to the chosen tab. The first time, and when the window changes, it is simply there.
  useLayoutEffect(() => {
    const place = () => {
      const tab = tabs.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!tab || !pill.current) return;
      pill.current.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.current.style.width = `${tab.offsetWidth}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    if (tabs.current) observer.observe(tabs.current);
    return () => observer.disconnect();
  }, [chosen]);

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (chosen + step + READERS.length) % READERS.length;
    setChosen(next);
    document.getElementById(`reader-${READERS[next]!.id}`)?.focus();
  }

  return (
    <div className="reader">
      <div ref={tabs} className="t-tabs reader-tabs" role="tablist" aria-label="Who is reading" onKeyDown={move}>
        <span ref={pill} className="t-tabs-pill" aria-hidden="true" />
        {READERS.map(({ id, name, hint }, i) => (
          <button
            key={id}
            id={`reader-${id}`}
            type="button"
            role="tab"
            className="t-tab reader-tab"
            aria-selected={i === chosen}
            aria-controls="reader-body"
            tabIndex={i === chosen ? 0 : -1}
            onClick={() => setChosen(i)}
          >
            <strong>{name}</strong>
            <span>{hint}</span>
          </button>
        ))}
      </div>
      <div className="reader-body" id="reader-body" role="tabpanel" aria-labelledby={`reader-${reader.id}`} key={reader.id}>
        {reader.id === "hr" && (
          <>
            <h3>The setup guide tells new people to run a command that does not exist.</h3>
            <p>A new colleague follows the guide on their first day and gets stuck at step two. Nobody did anything wrong. The command was renamed, and the guide was not.</p>
          </>
        )}
        {reader.id === "qa" && (
          <>
            <h3>Follow the guide and watch step two fail.</h3>
            <ol>
              <li>Open the README and go to “Setup”.</li>
              <li>
                Run <code>{claim.text}</code>, as it says there.
              </li>
              <li>You expect the database to be prepared. Instead, npm answers that this script is missing.</li>
            </ol>
          </>
        )}
        {reader.id === "dev" && (
          <>
            <h3>{claim.finding?.title}</h3>
            <p>
              The guide asks for it in <span className="mono">{`${claim.path}:${claim.startLine}`}</span>. The script is now called <code>db:deploy</code> in
              package.json, so correct the guide or bring the old name back.
            </p>
            <CodeSide claim={claim} source={source} />
          </>
        )}
      </div>
    </div>
  );
}
