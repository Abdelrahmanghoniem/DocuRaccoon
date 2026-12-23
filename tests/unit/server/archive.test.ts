import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { gzipSync } from "node:zlib";
import { pack } from "tar-stream";
import { afterAll, describe, expect, it } from "vitest";
import { readArchive } from "@/server/github/archive";
import { planSnapshot } from "@/server/github/snapshot";

const folder = mkdtempSync(join(tmpdir(), "docuraccoon-git-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));
const git = (...args: string[]) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.autocrlf=false", ...args], { cwd: folder });

describe("readArchive", () => {
  it("reads what git archive writes, the format GitHub serves", async () => {
    const long = `${"deep-folder-name/".repeat(7)}file.md`;
    execFileSync(process.execPath, ["-e", `require("fs").mkdirSync(require("path").dirname(process.argv[1]),{recursive:true})`, join(folder, long)]);
    writeFileSync(join(folder, long), "long path");
    writeFileSync(join(folder, "README.md"), "héllo\r\n");
    writeFileSync(join(folder, "hidden.md"), "hidden");
    writeFileSync(join(folder, ".gitattributes"), "hidden.md export-ignore\n");
    git("init", "-q");
    git("add", ".");
    git("commit", "-qm", "x");
    const archive = git("archive", "--format=tar.gz", "--prefix=acme-orders-abc/", "HEAD");
    const contents = await readArchive(Readable.from([archive]), new Set(["README.md", long, "hidden.md"]));
    expect(Object.fromEntries(contents)).toEqual({ "README.md": "héllo\r\n", [long]: "long path" });
  });

  const archiveOf = async (add: (archive: ReturnType<typeof pack>) => void) => {
    const archive = pack();
    add(archive);
    archive.finalize();
    const chunks: Buffer[] = [];
    for await (const chunk of archive) chunks.push(chunk as Buffer);
    return Readable.from([gzipSync(Buffer.concat(chunks))]);
  };

  it("ignores links and files nobody asked for", async () => {
    const archive = await archiveOf((a) => {
      a.entry({ name: "x/link.md", type: "symlink", linkname: "/etc/passwd" });
      a.entry({ name: "x/../../evil.ts" }, "evil");
      a.entry({ name: "x/ok.ts" }, "ok");
    });
    expect([...(await readArchive(archive, new Set(["ok.ts", "link.md"])))]).toEqual([["ok.ts", "ok"]]);
  });

  it("stops at the unpacked limit, however small the download is", async () => {
    const bomb = await archiveOf((a) => a.entry({ name: "x/bomb.ts" }, "0".repeat(5_000_000)));
    const limits = { compressedBytes: 1_000_000, unpackedBytes: 1_000_000 };
    await expect(readArchive(bomb, new Set(), limits)).rejects.toMatchObject({ code: "REPOSITORY_TOO_LARGE" });
  });

  it("rejects a file that is not an archive", async () => {
    await expect(readArchive(Readable.from([Buffer.from("<html>")]), new Set())).rejects.toThrow();
  });
});

describe("planSnapshot", () => {
  const blob = (path: string, size = 10) => ({ path, size, mode: "100644", type: "blob" as const });

  it("lists every path but reads only useful, safe files", () => {
    const { snapshot, wanted } = planSnapshot([
      blob("README.md"),
      blob("logo.png", 5_000_000),
      blob(".env"),
      blob(".env.example"),
      blob("certs/server.pem"),
      blob("data.json", 2_000_000),
      blob("node_modules/a/index.js"),
      { path: "src", mode: "040000", type: "tree" },
      { path: "current", mode: "120000", type: "blob", size: 4 },
      { path: "lib/shared", mode: "160000", type: "commit" },
    ]);
    expect([...wanted]).toEqual(["README.md", ".env.example"]);
    expect(snapshot.paths).toHaveLength(7);
    expect(snapshot.links).toEqual(["current"]);
    expect(snapshot.submodules).toEqual(["lib/shared"]);
    expect(snapshot.skipped.map((file) => file.path)).toEqual(["data.json", "node_modules/a/index.js"]);
  });

  it("refuses repositories that are too large before downloading them", () => {
    expect(() => planSnapshot([blob("video.mp4", 500_000_000)])).toThrow(/too large/);
  });
});
