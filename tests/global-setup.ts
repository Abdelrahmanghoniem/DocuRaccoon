import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

interface Binaries {
  initdb: string;
  pg_ctl: string;
  postgres: string;
}

/** The binaries ship as one optional package per platform, installed by `embedded-postgres`. */
async function loadBinaries(): Promise<Binaries> {
  const platform = process.platform === "win32" ? "windows" : process.platform;
  const { initdb, pg_ctl, postgres }: Binaries = await import(`@embedded-postgres/${platform}-${process.arch}`);
  // npm does not keep the execute permission on Linux and macOS.
  if (process.platform !== "win32") [initdb, pg_ctl, postgres].forEach((file) => chmodSync(file, 0o755));
  return { initdb, pg_ctl, postgres };
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => (address && typeof address === "object" ? resolve(address.port) : reject(new Error("no port"))));
    });
  });
}

/** Starts a throwaway real Postgres, so isolation tests run anywhere without a cloud account. */
export default async function setup() {
  const { initdb, pg_ctl } = await loadBinaries();
  const root = mkdtempSync(join(tmpdir(), "docuraccoon-pg-"));
  const data = join(root, "data");
  const port = await freePort();
  // pg_ctl leaves a server running, so it must not inherit pipes that would keep this process waiting.
  const run = (file: string, args: string[]) => execFileSync(file, args, { stdio: "ignore" });

  run(initdb, ["-D", data, "-U", "postgres", "--auth=trust", "--encoding=UTF8", "--locale=C", "--no-sync"]);
  const serverOptions = `-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories= -c fsync=off`;
  run(pg_ctl, ["start", "-w", "-D", data, "-l", join(root, "server.log"), "-o", serverOptions]);

  const teardown = () => {
    run(pg_ctl, ["stop", "-w", "-m", "fast", "-D", data]);
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };

  try {
    const ownerUrl = `postgresql://postgres@127.0.0.1:${port}/postgres`;
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
      env: { ...process.env, DIRECT_DATABASE_URL: ownerUrl },
      stdio: "pipe",
    });
    const owner = new pg.Client({ connectionString: ownerUrl });
    await owner.connect();
    await owner.query("ALTER ROLE docuraccoon_app WITH LOGIN");
    await owner.end();

    process.env.DATABASE_URL = `postgresql://docuraccoon_app@127.0.0.1:${port}/postgres`;
    // One connection forces users to share it, which is what a pooler does.
    process.env.DB_POOL_MAX = "1";
  } catch (error) {
    teardown();
    throw error;
  }
  return teardown;
}
