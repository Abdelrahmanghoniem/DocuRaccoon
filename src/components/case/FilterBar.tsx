"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { KIND_LABEL, SEVERITY_LABEL, VERIFICATION } from "@/case/classification";
import { hrefTo, isFiltering, type Filter, type View } from "@/case/filter";

const TYPING_PAUSE_MS = 300;

interface Props {
  path: string;
  view: View;
  filter: Filter;
}

/** Search and filters. They live in the address, so a filtered list can be shared and survives going back. */
export function FilterBar({ path, view, filter }: Props) {
  const router = useRouter();
  const [text, setText] = useState(filter.query ?? "");
  const [isOpen, setIsOpen] = useState(isFiltering(filter));
  const [isPending, startTransition] = useTransition();
  const go = (next: Filter) => startTransition(() => router.replace(hrefTo(path, view, next), { scroll: false }));

  useEffect(() => {
    const query = text.trim() || undefined;
    if (query === filter.query) return;
    const timer = setTimeout(() => startTransition(() => router.replace(hrefTo(path, view, { ...filter, query }), { scroll: false })), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, filter, path, view, router]);

  const { severity, kind, verification } = filter;
  const active = [severity, kind, verification].filter(Boolean).length;
  return (
    <form role="search" className="filters" aria-label="Findings" aria-busy={isPending} onSubmit={(event) => event.preventDefault()}>
      <button type="button" className="button button-text filters-toggle" aria-expanded={isOpen} aria-controls="more-filters" onClick={() => setIsOpen(!isOpen)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M11 11l3.5 3.5M12.5 7a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z" />
        </svg>
        Search and filter{active > 0 && ` (${active})`}
      </button>
      <div className="filters-more" id="more-filters" hidden={!isOpen}>
        <input
          type="search"
          className="input"
          aria-label="Search findings"
          placeholder="Search text or file"
          maxLength={100}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {/* Only contradictions have a severity that means something. */}
        {(view === "all" || view === "contradicted" || view === "dismissed") && (
          <Choice label="Severity" value={severity} options={SEVERITY_LABEL} onChange={(value) => go({ ...filter, severity: value })} />
        )}
        <Choice
          label="Verification"
          value={verification}
          options={{ rule: VERIFICATION.rule.label, ai: VERIFICATION.ai.label, none: VERIFICATION.none.label }}
          onChange={(value) => go({ ...filter, verification: value })}
        />
        <Choice label="Claim type" value={kind} options={KIND_LABEL} onChange={(value) => go({ ...filter, kind: value })} />
        {isFiltering(filter) && (
          <button
            type="button"
            className="button button-text"
            onClick={() => {
              setText("");
              go({});
            }}
          >
            Clear
          </button>
        )}
      </div>
    </form>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  value: T | undefined;
  options: Record<T, string>;
  onChange: (value: T | undefined) => void;
}

function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  return (
    <label className="choice">
      <span>{label}</span>
      <select className="input" value={value ?? ""} onChange={(event) => onChange((event.target.value || undefined) as T | undefined)}>
        <option value="">Any</option>
        {Object.entries<string>(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
