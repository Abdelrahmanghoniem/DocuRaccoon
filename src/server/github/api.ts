import "server-only";
import { z } from "zod";
import { errors } from "../errors";

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

export interface GitHubRepository {
  githubId: string;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
}

export interface TreeEntry {
  path: string;
  /** Git's file mode: 120000 is a symlink, 160000 a submodule. */
  mode: string;
  type: "blob" | "tree" | "commit";
  size?: number;
}

/** Errors never include the request URL, because an archive redirect carries a temporary token. */
async function request(token: string, path: string, { accept = "application/vnd.github+json", timeout = 15_000 } = {}) {
  let response: Response;
  try {
    response = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: accept,
        Authorization: `Bearer ${token}`,
        "User-Agent": "DocuRaccoon",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw errors.githubUnavailable();
  }
  if (response.ok) return response;
  if (response.status === 401) throw errors.githubNotConnected();
  const isLimited = response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after");
  if (response.status === 429 || (response.status === 403 && isLimited)) throw errors.githubRateLimited();
  if (response.status === 409) throw errors.repositoryEmpty();
  if (response.status >= 500) throw errors.githubUnavailable();
  throw errors.notFound("Repository");
}

async function json<T extends z.ZodType>(token: string, path: string, schema: T, timeout?: number): Promise<z.infer<T>> {
  const response = await request(token, path, { timeout });
  const parsed = schema.safeParse(await response.json().catch(() => undefined));
  if (!parsed.success) throw errors.githubUnavailable();
  return parsed.data;
}

const repositorySchema = z
  .object({ id: z.number(), full_name: z.string(), default_branch: z.string(), private: z.boolean() })
  .transform((r): GitHubRepository => ({
    githubId: String(r.id),
    fullName: r.full_name,
    defaultBranch: r.default_branch,
    isPrivate: r.private,
  }));

export async function readLogin(token: string): Promise<string> {
  return (await json(token, "/user", z.object({ login: z.string() }))).login;
}

/** Repositories the user has let the app read. `isComplete` is false when there are more than we list. */
export async function listRepositories(token: string): Promise<{ repositories: GitHubRepository[]; isComplete: boolean }> {
  const installations = await pages(async (query) => {
    const schema = z.object({ installations: z.array(z.object({ id: z.number() })) });
    return (await json(token, `/user/installations?${query}`, schema)).installations;
  });
  const lists = await Promise.all(
    installations.items.map(({ id }) =>
      pages(async (query) => {
        const schema = z.object({ repositories: z.array(repositorySchema) });
        return (await json(token, `/user/installations/${id}/repositories?${query}`, schema)).repositories;
      }),
    ),
  );
  return {
    repositories: lists.flatMap((list) => list.items).sort((a, b) => a.fullName.localeCompare(b.fullName)),
    isComplete: installations.isComplete && lists.every((list) => list.isComplete),
  };
}

async function pages<T>(read: (query: string) => Promise<T[]>): Promise<{ items: T[]; isComplete: boolean }> {
  const items: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const found = await read(`per_page=${PAGE_SIZE}&page=${page}`);
    items.push(...found);
    if (found.length < PAGE_SIZE) return { items, isComplete: true };
  }
  return { items, isComplete: false };
}

/** By id, so a renamed repository is still found. */
export const readRepository = (token: string, githubId: string) =>
  json(token, `/repositories/${encodeURIComponent(githubId)}`, repositorySchema);

export async function readHeadCommit(token: string, { fullName, defaultBranch }: GitHubRepository): Promise<string> {
  const path = `/repos/${fullName}/commits/${encodeURIComponent(defaultBranch)}`;
  const sha = await (await request(token, path, { accept: "application/vnd.github.sha" })).text();
  if (!/^[0-9a-f]{40,64}$/.test(sha)) throw errors.githubUnavailable();
  return sha;
}

const treeSchema = z.object({
  truncated: z.boolean(),
  tree: z.array(
    z.object({ path: z.string(), mode: z.string(), type: z.enum(["blob", "tree", "commit"]), size: z.number().optional() }),
  ),
});

/** Every path of the commit. A partial list could make existing files look missing, so it is refused. */
export async function readTree(token: string, fullName: string, sha: string): Promise<TreeEntry[]> {
  const { truncated, tree } = await json(token, `/repos/${fullName}/git/trees/${sha}?recursive=1`, treeSchema, 30_000);
  if (truncated) throw errors.repositoryTooLarge();
  return tree;
}

export async function downloadArchive(token: string, fullName: string, sha: string) {
  const { body } = await request(token, `/repos/${fullName}/tarball/${sha}`, { timeout: 60_000 });
  if (!body) throw errors.githubUnavailable();
  return body;
}
