import "server-only";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { extract } from "tar-stream";
import { MAX_FILE_BYTES } from "@/engine/files";
import { errors } from "../errors";

export interface ArchiveLimits {
  compressedBytes: number;
  unpackedBytes: number;
}

const DEFAULT_LIMITS: ArchiveLimits = { compressedBytes: 150_000_000, unpackedBytes: 500_000_000 };

/**
 * Reads the wanted files of a GitHub .tar.gz in memory. Nothing is written to disk or executed, and limits are checked
 * on the bytes that arrive, not on sizes the archive claims.
 */
export async function readArchive(
  archive: Readable,
  wanted: ReadonlySet<string>,
  limits: ArchiveLimits = DEFAULT_LIMITS,
): Promise<Map<string, string>> {
  const contents = new Map<string, string>();
  const entries = extract();

  const collect = async () => {
    for await (const entry of entries) {
      // GitHub puts everything in one folder named after the commit.
      const path = entry.header.name.slice(entry.header.name.indexOf("/") + 1);
      const isWanted = entry.header.type === "file" && wanted.has(path) && (entry.header.size ?? 0) <= MAX_FILE_BYTES;
      if (!isWanted) {
        entry.resume();
        continue;
      }
      const chunks: Buffer[] = [];
      for await (const chunk of entry) chunks.push(chunk as Buffer);
      contents.set(path, Buffer.concat(chunks).toString("utf8"));
    }
  };

  const [unpacked, collected] = await Promise.allSettled([
    pipeline(archive, atMost(limits.compressedBytes), createGunzip(), atMost(limits.unpackedBytes), entries),
    collect(),
  ]);
  if (unpacked.status === "rejected") throw unpacked.reason;
  if (collected.status === "rejected") throw collected.reason;
  return contents;
}

function atMost(limit: number): Transform {
  let total = 0;
  return new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      total += chunk.length;
      if (total > limit) callback(errors.repositoryTooLarge());
      else callback(null, chunk);
    },
  });
}
