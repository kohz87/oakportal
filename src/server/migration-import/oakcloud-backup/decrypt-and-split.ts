import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { createArchiveDecipher } from "./create-archive-decipher";
import { createByteBudget } from "./create-byte-budget";
import { createEntrySplitter } from "./create-entry-splitter";
import { drainStream } from "./drain-stream";
import type { ArchiveFrame } from "./read-archive-frame";

// Streams ciphertext through the decipher and gunzip into the splitter. Resolves only after the GCM tag has been checked.
export async function decryptAndSplit(
  filePath: string,
  password: string,
  frame: ArchiveFrame,
  stagingDir: string,
  maxBytes: number,
): Promise<string[]> {
  const splitter = createEntrySplitter(stagingDir, createByteBudget(maxBytes));
  await pipeline(
    createReadStream(filePath, { start: frame.cipherStart, end: frame.cipherEnd - 1 }),
    createArchiveDecipher(password, frame),
    createGunzip(),
    splitter.stream,
    drainStream,
  );
  return splitter.names;
}
