import type { Metadata } from "next";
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
        <section className="panel">
          <h2>No open cases</h2>
          <p className="muted">
            Quiet. Too quiet. Connecting a GitHub repository is the next thing being built; your first case will appear
            here.
          </p>
        </section>
      ) : (
        <ul className="case-list">
          {investigations.map((investigation) => (
            <li key={investigation.id} className="panel case-row">
              <span className="mono">
                {investigation.repository.fullName} @ {investigation.commitSha.slice(0, 7)}
              </span>
              <span className="muted">{STATUS_LABEL[investigation.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
