import "server-only";
import { withOwner } from "../db/owner";
import { decrypt, encrypt } from "../encryption";
import { AppError, errors } from "../errors";
import { readLogin } from "./api";
import { exchangeCode, refreshTokens, revokeAuthorization, type Attempt, type Tokens } from "./oauth";

const REFRESH_MARGIN_MS = 5 * 60_000;
const REFRESH_LEASE_MS = 30_000;
const WAIT_MS = 500;
const MAX_WAITS = 40;

const contextOf = (ownerId: string, field: "access" | "refresh") => `github:${field}:${ownerId}`;

const encryptTokens = (ownerId: string, tokens: Tokens) => ({
  accessToken: encrypt(tokens.accessToken, contextOf(ownerId, "access")),
  accessTokenExpiresAt: tokens.accessTokenExpiresAt,
  refreshToken: tokens.refreshToken && encrypt(tokens.refreshToken, contextOf(ownerId, "refresh")),
  refreshLeaseUntil: null,
});

/** Tokens written with a retired key cannot be read. The user has to connect again. */
function read(value: string, ownerId: string, field: "access" | "refresh"): string {
  try {
    return decrypt(value, contextOf(ownerId, field));
  } catch {
    throw errors.githubNotConnected();
  }
}

const find = (ownerId: string) => withOwner(ownerId, (tx) => tx.gitHubConnection.findUnique({ where: { ownerId } }));

export async function connectedLogin(ownerId: string): Promise<string | undefined> {
  return (await find(ownerId))?.login;
}

export async function completeConnection({ ownerId, verifier }: Attempt, code: string): Promise<void> {
  const tokens = await exchangeCode(code, verifier);
  const data = { login: await readLogin(tokens.accessToken), ...encryptTokens(ownerId, tokens) };
  await withOwner(ownerId, async (tx) => {
    await tx.gitHubConnection.deleteMany({ where: { ownerId } });
    await tx.gitHubConnection.create({ data: { ownerId, ...data } });
  });
}

/** Forgets the tokens and asks GitHub to withdraw the authorization (needs an unexpired token). Existing cases stay. */
export async function disconnect(ownerId: string): Promise<void> {
  const connection = await find(ownerId);
  if (!connection) return;
  await withOwner(ownerId, (tx) => tx.gitHubConnection.deleteMany({ where: { ownerId } }));
  let token: string;
  try {
    token = read(connection.accessToken, ownerId, "access");
  } catch {
    return;
  }
  await revokeAuthorization(token);
}

/** Runs `fn` with a valid token. If GitHub no longer accepts it, the dead connection is removed. */
export async function withGitHub<T>(ownerId: string, fn: (token: string) => Promise<T>): Promise<T> {
  const connection = await freshConnection(ownerId);
  try {
    return await fn(read(connection.accessToken, ownerId, "access"));
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== "GITHUB_NOT_CONNECTED") throw error;
    const { count } = await forget(ownerId, connection.accessToken);
    // A refresh ends the old token at once, so work that was using it only has to try again.
    throw count === 1 ? error : errors.githubUnavailable();
  }
}

/** Only if it still holds the same token: the user may have reconnected in the meantime. */
const forget = (ownerId: string, accessToken: string) =>
  withOwner(ownerId, (tx) => tx.gitHubConnection.deleteMany({ where: { ownerId, accessToken } }));

async function freshConnection(ownerId: string) {
  for (let wait = 0; wait < MAX_WAITS; wait++) {
    const connection = await find(ownerId);
    if (!connection) throw errors.githubNotConnected();
    const { accessToken, accessTokenExpiresAt } = connection;
    if (!accessTokenExpiresAt || accessTokenExpiresAt.getTime() > Date.now() + REFRESH_MARGIN_MS) return connection;
    if (await takeRefreshLease(ownerId, accessToken)) await refresh(ownerId, connection);
    else await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  }
  throw errors.githubUnavailable();
}

/** GitHub refresh tokens work once, so two requests must not use the same one. */
async function takeRefreshLease(ownerId: string, accessToken: string): Promise<boolean> {
  const now = new Date();
  const { count } = await withOwner(ownerId, (tx) =>
    tx.gitHubConnection.updateMany({
      where: { ownerId, accessToken, OR: [{ refreshLeaseUntil: null }, { refreshLeaseUntil: { lt: now } }] },
      data: { refreshLeaseUntil: new Date(now.getTime() + REFRESH_LEASE_MS) },
    }),
  );
  return count === 1;
}

async function refresh(ownerId: string, connection: { accessToken: string; refreshToken: string | null }): Promise<void> {
  const where = { ownerId, accessToken: connection.accessToken };
  try {
    if (!connection.refreshToken) throw errors.githubNotConnected();
    const tokens = await refreshTokens(read(connection.refreshToken, ownerId, "refresh"));
    await withOwner(ownerId, (tx) => tx.gitHubConnection.updateMany({ where, data: encryptTokens(ownerId, tokens) }));
  } catch (error) {
    if (error instanceof AppError && error.code === "GITHUB_NOT_CONNECTED") await forget(ownerId, connection.accessToken);
    else await withOwner(ownerId, (tx) => tx.gitHubConnection.updateMany({ where, data: { refreshLeaseUntil: null } }));
    throw error;
  }
}
