import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { ActionButton } from "@/components/ActionButton";
import { summaryOf } from "@/components/case/summary";
import { Masthead } from "@/components/Masthead";
import { PageTransition } from "@/components/Transitions";
import { RepositoryList } from "@/components/RepositoryList";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { listRepositories } from "@/server/github/api";
import { githubConfig, isGitHubConfigured } from "@/server/github/config";
import { connectedLogin, withGitHub } from "@/server/github/connection";
import { listInvestigations } from "@/server/investigations/case-file";

export const metadata: Metadata = { title: "Repositories" };

export default async function RepositoriesPage({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const user = await requirePageUser();
  const { problem } = await searchParams;
  return (
    <>
      <Masthead scene="dusk" raccoon={{ mood: "idle", line: "Pick a suspect." }}>
        <h1>Repositories</h1>
        <p>Choose one to investigate. DocuRaccoon reads the newest commit of its default branch.</p>
      </Masthead>
      <PageTransition>
        <div className="page">
          {problem === "connect" && (
            <p className="notice notice-problem" role="alert">
              GitHub was not connected. Nothing was saved. Try again.
            </p>
          )}
          {isGitHubConfigured() ? (
            <Suspense fallback={<Waiting />}>
              <ViewTransition enter="reveal" default="none">
                <Connection ownerId={user.id} />
              </ViewTransition>
            </Suspense>
          ) : (
            <NotConfigured />
          )}
        </div>
      </PageTransition>
    </>
  );
}

/** GitHub can take a moment to list repositories. */
function Waiting() {
  return (
    <div className="records" role="status">
      <p className="muted">Asking GitHub for your repositories</p>
      <div className="placeholder" />
      <div className="placeholder" />
      <div className="placeholder" />
    </div>
  );
}

function NotConfigured() {
  return (
    <section className="panel empty">
      <h2>GitHub is not set up on this server</h2>
      <p>Add the GitHub App settings listed in the README, then restart the server.</p>
    </section>
  );
}

function ConnectPanel() {
  return (
    <section className="panel connect">
      <div className="empty">
        <h2>Connect GitHub</h2>
        <p>DocuRaccoon reads code and never changes it. You choose which repositories it may open.</p>
        {/* A plain link: this address redirects to GitHub, so it must not be prefetched. */}
        <a className="button button-primary" href="/api/github/connect">
          Connect GitHub
        </a>
      </div>
      <dl className="facts">
        <div>
          <dt>What is stored</dt>
          <dd>The documentation lines it checks and the code lines it cites, not your source files.</dd>
        </div>
        <div>
          <dt>Public repositories</dt>
          <dd>Short code excerpts are sent to Groq, an AI service, to check prose.</dd>
        </div>
        <div>
          <dt>Private repositories</dt>
          <dd>Checked by rules only, on our own server.</dd>
        </div>
      </dl>
    </section>
  );
}

async function loadRepositories(ownerId: string) {
  try {
    return await withGitHub(ownerId, listRepositories);
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
}

async function Connection({ ownerId }: { ownerId: string }) {
  const login = await connectedLogin(ownerId);
  if (!login) return <ConnectPanel />;
  const [result, cases] = await Promise.all([loadRepositories(ownerId), listInvestigations(ownerId)]);
  if (result instanceof AppError) {
    if (result.code === "GITHUB_NOT_CONNECTED") return <ConnectPanel />;
    return (
      <p className="notice notice-problem" role="alert">
        {result.message}
      </p>
    );
  }

  const { repositories, isComplete } = result;
  // Newest first, so the first one that fits is the last case.
  const lastCaseOf = (fullName: string) => {
    const last = cases.find(({ repository }) => repository.fullName === fullName);
    return last && { id: last.id, label: summaryOf(last).label };
  };
  return (
    <>
      <div className="toolbar">
        <p className="muted">
          Connected as <span className="mono">{login}</span>
        </p>
        <div className="actions">
          <a className="button" href={`https://github.com/apps/${githubConfig().GITHUB_APP_SLUG}/installations/new`}>
            Choose repositories on GitHub
          </a>
          <ActionButton url="/api/github/connection" method="DELETE" busyLabel="Disconnecting">
            Disconnect
          </ActionButton>
        </div>
      </div>
      {repositories.length === 0 ? (
        <section className="panel empty">
          <h2>Nothing to sniff yet</h2>
          <p>Choose at least one repository on GitHub. It will appear here when you come back.</p>
        </section>
      ) : (
        <RepositoryList repositories={repositories.map((repository) => ({ ...repository, lastCase: lastCaseOf(repository.fullName) }))} />
      )}
      {!isComplete && <p className="muted">You have more repositories than we list. Choose fewer on GitHub to find one.</p>}
    </>
  );
}
