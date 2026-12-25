import { blockPadding } from "./block-padding";
import { createByteReader } from "./create-byte-reader";
import { parseTarOctal } from "./parse-tar-octal";
import { readTarName } from "./read-tar-name";
import { tarChecksum } from "./tar-checksum";
import { TAR_BLOCK, type TarStreamEntry } from "./tar-types";

const REGULAR_FILE_FLAG = 0x30;
const OLD_REGULAR_FILE_FLAG = 0;
const DAMAGED = "Backup archive is damaged.";

// Reads the regular files of a ustar archive, in order, as the bytes arrive. Read each body before asking for the next entry; what is
// left of it is skipped. Stops at the first zero block, then reads to the end, so the checks at the end of the file (gzip, the lock's
// tag) always run. A header whose checksum does not match, or a file that runs past the end, throws: the archive is damaged.
export async function* readTarStream(source: AsyncIterable<Uint8Array>): AsyncGenerator<TarStreamEntry, void, void> {
  const reader = createByteReader(source);
  for (;;) {
    const header = await reader.exactly(TAR_BLOCK);
    if (header === null || header.every((byte) => byte === 0)) break;
    if (parseTarOctal(header.subarray(148, 156)) !== tarChecksum(header)) throw new Error(DAMAGED);
    const sizeBytes = parseTarOctal(header.subarray(124, 136));
    let left = sizeBytes;
    const body = async function* (): AsyncGenerator<Uint8Array, void, void> {
      while (left > 0) {
        const piece = await reader.some(left);
        if (piece === null) throw new Error(DAMAGED);
        left -= piece.byteLength;
        yield piece;
      }
    };
    const flag = header[156];
    if (flag === REGULAR_FILE_FLAG || flag === OLD_REGULAR_FILE_FLAG) yield { name: readTarName(header), sizeBytes, body: body() };
    for await (const piece of body()) void piece;
    if (blockPadding(sizeBytes) > 0) await reader.exactly(blockPadding(sizeBytes));
  }
  while ((await reader.some(Number.MAX_SAFE_INTEGER)) !== null);
}
