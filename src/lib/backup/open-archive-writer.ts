import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { open } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import type { ArchiveFileWriter } from "./archive-writer";
import { assertBackupFits } from "./assert-backup-fits";
import { HEADER_BYTES, TAG_BYTES } from "./lock/lock-constants";
import type { LockSeal } from "./lock/create-lock-seal";
import { blockPadding } from "./tar/block-padding";
import { buildTarHeader } from "./tar/build-tar-header";
import { TAR_BLOCK } from "./tar/tar-types";

const CHUNK_BYTES = 256 * 1024;
const END_MARKER_BLOCKS = 2;

// Writes a backup file piece by piece: tar, then gzip, then (with a seal) the lock's encryption, then the disk. Only a few pieces are in
// memory at a time, and zlib works on another thread, so a backup of any size leaves the site running. The format is the one backups
// have always had: a gzipped ustar archive, or header | GCM tag | ciphertext of one.
export function openArchiveWriter(path: string, options: { seal: LockSeal | null; createdAt: Date }): ArchiveFileWriter {
  const { seal } = options;
  const mtimeSeconds = Math.floor(options.createdAt.getTime() / 1000);
  const gzip = createGzip({ level: 6, chunkSize: CHUNK_BYTES });
  const out = createWriteStream(path);
  if (seal) out.write(Buffer.concat([seal.header, Buffer.alloc(TAG_BYTES)]));
  const measured = async function* (source: AsyncIterable<Uint8Array>) {
    let total = seal ? HEADER_BYTES + TAG_BYTES : 0;
    for await (const chunk of source) {
      total += chunk.byteLength;
      assertBackupFits(total);
      yield chunk;
    }
  };
  const written = seal ? pipeline(gzip, seal.cipher, measured, out) : pipeline(gzip, measured, out);
  // The failure is thrown by the next write or by finish; this only keeps it from being reported twice.
  written.catch(() => undefined);
  const write = async (chunk: Uint8Array): Promise<void> => {
    if (gzip.destroyed) return written;
    if (!gzip.write(chunk)) await Promise.race([once(gzip, "drain"), written]);
  };
  return {
    add: async (name, sizeBytes, body) => {
      await write(buildTarHeader(name, sizeBytes, mtimeSeconds));
      let added = 0;
      for await (const chunk of body) {
        added += chunk.byteLength;
        await write(chunk);
      }
      if (added !== sizeBytes) throw new Error("A backup entry is not the size it said: " + name);
      if (blockPadding(sizeBytes) > 0) await write(new Uint8Array(blockPadding(sizeBytes)));
    },
    finish: async () => {
      await write(new Uint8Array(END_MARKER_BLOCKS * TAR_BLOCK));
      gzip.end();
      await written;
      const file = await open(path, "r+");
      try {
        if (seal) await file.write(seal.cipher.getAuthTag(), 0, TAG_BYTES, HEADER_BYTES);
        await file.sync();
      } finally {
        await file.close();
      }
    },
    abort: async () => {
      gzip.destroy();
      await written.catch(() => undefined);
    },
  };
}
