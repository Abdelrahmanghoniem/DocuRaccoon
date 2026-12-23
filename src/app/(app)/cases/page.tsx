import type { Metadata } from "next";
import Link from "next/link";
import { requirePageUser } from "@/server/auth/session";
import { listInvestigations } from "@/server/investigations/service";

export const metadata: Metadata = { title: "Cases" };

const STATUS_LABEL = {
  QUEUED: "Queued",
  RUNNING: "Investigating",
  SUCCEEDED: "Complete",
  PARTIAL: "Partly reviewed",
  FAILED: "Failed",
} as const;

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
              <span className="muted">{STATUS_LABEL[investigation.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
