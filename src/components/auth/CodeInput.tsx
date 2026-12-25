"use client";

import { useRef } from "react";

const LENGTH = 6;

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Called once all digits are there, so nobody has to press a button after pasting. */
  onComplete: (value: string) => void;
  isDisabled: boolean;
  problemId?: string;
}

/**
 * Six boxes drawn over one real field. One field keeps pasting, autofill from the email and screen readers working, which
 * six separate fields break.
 */
export function CodeInput({ value, onChange, onComplete, isDisabled, problemId }: Props) {
  const field = useRef<HTMLInputElement>(null);
  return (
    <div className={`code t-input${problemId ? " is-shaking" : ""}`} data-invalid={problemId ? true : undefined} onClick={() => field.current?.focus()}>
      <input
        ref={field}
        id="code"
        name="code"
        className="code-field"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        required
        autoFocus
        value={value}
        readOnly={isDisabled}
        aria-invalid={problemId ? true : undefined}
        aria-describedby={problemId}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, LENGTH);
          onChange(digits);
          if (digits.length === LENGTH && digits !== value) onComplete(digits);
        }}
      />
      {Array.from({ length: LENGTH }, (_, i) => (
        <span key={i} className="code-box" data-next={i === Math.min(value.length, LENGTH - 1) || undefined} aria-hidden="true">
          {value[i] ? <span className="otp-digit">{value[i]}</span> : i === value.length && <span className="otp-caret" />}
        </span>
      ))}
    </div>
  );
}
