import type { Metadata } from "next";
import Link from "next/link";
import { count } from "@/count";
import { requirePageUser } from "@/server/auth/session";
import { listInvestigations } from "@/server/investigations/case-file";

export const metadata: Metadata = { title: "Cases" };

const STATUS_LABEL = {
  QUEUED: "Queued",
  RUNNING: "Investigating",
  SUCCEEDED: "Complete",
  PARTIAL: "Partly reviewed",
  FAILED: "Failed",
} as const;

const openedOn = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

type Row = Awaited<ReturnType<typeof listInvestigations>>[number];

/** A number only when there are results: "0" next to a failed case would look like good news. */
function outcomeOf({ status, contradicted, dismissed }: Row): string {
  const label = STATUS_LABEL[status];
  const suffix = dismissed > 0 ? `, ${dismissed} dismissed` : "";
  if (status === "SUCCEEDED") return `${label}, ${count(contradicted, "contradiction")}${suffix}`;
  if (status === "PARTIAL") return `${label}, ${count(contradicted, "contradiction")} so far${suffix}`;
  return label;
}

export default async function CasesPage() {
  const user = await requirePageUser();
  const investigations = await listInvestigations(user.id);

  return (
    <>
      <h1>Cases</h1>
      {investigations.length === 0 ? (
        <section className="panel stack">
          <h2>No open cases</h2>
          <p className="muted">
            Quiet. Too quiet. Pick a repository and we will compare its docs with its code.
          </p>
          <Link className="button button-primary" href="/repositories">
            Choose a repository
          </Link>
        </section>
      ) : (
        <ul className="case-list">
          {investigations.map((investigation) => (
            <li key={investigation.id} className="panel case-row">
              <Link className="mono" href={`/cases/${investigation.id}`}>
                {investigation.repository.fullName} @ {investigation.commitSha.slice(0, 7)}
              </Link>
              <span className="muted">
                {outcomeOf(investigation)} · <time dateTime={investigation.createdAt.toISOString()}>{openedOn.format(investigation.createdAt)}</time>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
