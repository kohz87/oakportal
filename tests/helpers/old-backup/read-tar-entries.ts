import { blockPadding } from "@/lib/backup/tar/block-padding";
import { parseTarOctal } from "@/lib/backup/tar/parse-tar-octal";
import { readTarName } from "@/lib/backup/tar/read-tar-name";
import { tarChecksum } from "@/lib/backup/tar/tar-checksum";
import { TAR_BLOCK } from "@/lib/backup/tar/tar-types";
import type { TarEntry } from "./tar-entry";

const REGULAR_FILE_FLAG = 0x30;
const OLD_REGULAR_FILE_FLAG = 0;

// Reads the regular files of a ustar archive, in order. Stops at the first zero block. A header whose checksum
// does not match, or a file that runs past the end, means the archive is damaged and nothing is returned.
export function readTarEntries(archive: Uint8Array): TarEntry[] {
  const entries: TarEntry[] = [];
  let offset = 0;
  while (offset + TAR_BLOCK <= archive.byteLength) {
    const header = archive.subarray(offset, offset + TAR_BLOCK);
    if (header.every((byte) => byte === 0)) break;
    if (parseTarOctal(header.subarray(148, 156)) !== tarChecksum(header)) throw new Error("Backup archive is damaged.");
    const size = parseTarOctal(header.subarray(124, 136));
    const start = offset + TAR_BLOCK;
    const end = start + size;
    if (end > archive.byteLength) throw new Error("Backup archive is damaged.");
    const flag = header[156];
    if (flag === REGULAR_FILE_FLAG || flag === OLD_REGULAR_FILE_FLAG) {
      entries.push({
        name: readTarName(header),
        bytes: archive.subarray(start, end),
        mtimeSeconds: parseTarOctal(header.subarray(136, 148)),
      });
    }
    offset = end + blockPadding(size);
  }
  return entries;
}
