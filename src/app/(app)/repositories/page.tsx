import type { Metadata } from "next";
import { ActionButton } from "@/components/ActionButton";
import { requirePageUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { listRepositories } from "@/server/github/api";
import { githubConfig, isGitHubConfigured } from "@/server/github/config";
import { connectedLogin, withGitHub } from "@/server/github/connection";

export const metadata: Metadata = { title: "Repositories" };

export default async function RepositoriesPage({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const user = await requirePageUser();
  const { problem } = await searchParams;
  return (
    <>
      <h1>Repositories</h1>
      {problem === "connect" && (
        <p className="panel problem" role="alert">
          GitHub was not connected. Nothing was saved. Try again.
        </p>
      )}
      {isGitHubConfigured() ? <Connection ownerId={user.id} /> : <NotConfigured />}
    </>
  );
}

function NotConfigured() {
  return (
    <section className="panel">
      <h2>GitHub is not set up on this server</h2>
      <p className="muted">Add the GitHub App settings listed in the README, then restart the server.</p>
    </section>
  );
}

function ConnectPanel() {
  return (
    <section className="panel stack">
      <h2>Connect GitHub</h2>
      <p className="muted">
        DocuRaccoon reads code and never changes it. You choose which repositories it may open. It stores the
        documentation lines it checks and the code lines it cites, not your source files. For public repositories, short code excerpts are sent to Groq, an AI
        service, to check prose. Private repositories are checked by rules only, on our own server.
      </p>
      {/* A plain link: this address redirects to GitHub, so it must not be prefetched. */}
      <a className="button button-primary" href="/api/github/connect">
        Connect GitHub
      </a>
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
  const result = await loadRepositories(ownerId);
  if (result instanceof AppError) {
    if (result.code === "GITHUB_NOT_CONNECTED") return <ConnectPanel />;
    return (
      <p className="panel problem" role="alert">
        {result.message}
      </p>
    );
  }

  const { repositories, isComplete } = result;
  return (
    <div className="stack">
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
        <section className="panel">
          <h2>Nothing to sniff yet</h2>
          <p className="muted">Choose at least one repository on GitHub. It will appear here when you come back.</p>
        </section>
      ) : (
        <ul className="case-list">
          {repositories.map(({ githubId, fullName, isPrivate }) => (
            <li key={githubId} className="panel case-row">
              <span>
                <span className="mono">{fullName}</span> {isPrivate && <span className="tag">Private</span>}
              </span>
              <ActionButton
                url="/api/investigations"
                method="POST"
                body={{ githubId }}
                busyLabel="Opening case"
                label={`Investigate ${fullName}`}
                openCase
              >
                Investigate
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
      {!isComplete && <p className="muted">You have more repositories than we list. Choose fewer on GitHub to find one.</p>}
    </div>
  );
}
