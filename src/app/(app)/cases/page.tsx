import type { Metadata } from "next";
import Link from "next/link";
import { RaccoonMood } from "@/components/raccoon/RaccoonMood";
import { count } from "@/count";
import { requirePageUser } from "@/server/auth/session";
import { listInvestigations } from "@/server/investigations/case-file";

export const metadata: Metadata = { title: "Cases" };

const STATUS_LABEL = {
  QUEUED: "Queued",
  RUNNING: "Investigating",
  PARTIAL: "Partly reviewed",
  FAILED: "Failed",
} as const;

const openedOn = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

type Row = Awaited<ReturnType<typeof listInvestigations>>[number];

/** A number only when there are results: "0" next to a failed case would look like good news. */
function outcomeOf({ status, contradicted, dismissed }: Row): { label: string; look: string } {
  const suffix = dismissed > 0 ? `, ${dismissed} dismissed` : "";
  const look = contradicted > 0 ? "verified" : "consistent";
  if (status === "SUCCEEDED") {
    return { label: `${contradicted === 0 ? "No contradictions" : count(contradicted, "contradiction")}${suffix}`, look };
  }
  if (status === "PARTIAL") {
    return { label: `${STATUS_LABEL[status]}, ${count(contradicted, "contradiction")} so far${suffix}`, look: contradicted > 0 ? look : "open" };
  }
  return { label: STATUS_LABEL[status], look: "open" };
}

export default async function CasesPage() {
  const user = await requirePageUser();
  const investigations = await listInvestigations(user.id);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Cases</h1>
          {investigations.length > 0 && <p className="muted">Newest first. Every case is private to you.</p>}
        </div>
        {investigations.length > 0 && (
          <Link className="button button-primary" href="/repositories">
            Open a new case
          </Link>
        )}
      </header>
      {investigations.length === 0 ? (
        <>
          <RaccoonMood mood="asleep" />
          <section className="sheet empty">
            <h2>No open cases</h2>
            <p>Quiet. Too quiet. Pick a repository and we will compare its docs with its code.</p>
            <div className="actions">
              <Link className="button button-primary" href="/repositories">
                Choose a repository
              </Link>
              <Link className="button button-quiet" href="/demo">
                See a finished case
              </Link>
            </div>
          </section>
        </>
      ) : (
        <ul className="folders">
          {investigations.map((investigation) => {
            const { label, look } = outcomeOf(investigation);
            return (
              <li key={investigation.id} className="folder">
                <time className="folder-tab" dateTime={investigation.createdAt.toISOString()}>
                  {openedOn.format(investigation.createdAt)}
                </time>
                <div className="folder-body">
                  <span>
                    <Link className="folder-name" href={`/cases/${investigation.id}`}>
                      {investigation.repository.fullName}
                    </Link>{" "}
                    <span className="muted mono">@ {investigation.commitSha.slice(0, 7)}</span>
                  </span>
                  <span className={`stamp stamp-${look}`}>{label}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
