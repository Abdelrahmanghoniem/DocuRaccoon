"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionButton } from "./ActionButton";

/** Fewer than this can be read at a glance. */
const WORTH_SEARCHING = 6;

export interface RepositoryRow {
  githubId: string;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
  lastCase?: { id: string; label: string };
}

export function RepositoryList({ repositories }: { repositories: RepositoryRow[] }) {
  const [text, setText] = useState("");
  const shown = repositories.filter(({ fullName }) => fullName.toLowerCase().includes(text.trim().toLowerCase()));
  return (
    <>
      {repositories.length >= WORTH_SEARCHING && (
        <div className="search-row">
          <input
            type="search"
            className="input"
            aria-label="Search repositories"
            placeholder="Search repositories"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <p className="muted" role="status">
            {shown.length} of {repositories.length}
          </p>
        </div>
      )}
      {shown.length === 0 && <p className="panel">No repository has that in its name.</p>}
      <ul className="records">
        {shown.map(({ githubId, fullName, defaultBranch, isPrivate, lastCase }) => (
          <li key={githubId} className="record">
            <div className="record-main">
              <p className="record-name">
                {fullName} {isPrivate && <span className="badge badge-outline">Private</span>}
              </p>
              <p className="muted">
                Branch <span className="mono">{defaultBranch}</span>
                {lastCase && (
                  <>
                    . Last case: <Link href={`/cases/${lastCase.id}`}>{lastCase.label}</Link>
                  </>
                )}
              </p>
            </div>
            <ActionButton url="/api/investigations" method="POST" body={{ githubId }} busyLabel="Opening case" label={`Investigate ${fullName}`} openCase>
              Investigate
            </ActionButton>
          </li>
        ))}
      </ul>
    </>
  );
}
