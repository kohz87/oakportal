import { buildTarHeader } from "@/lib/backup/tar/build-tar-header";
import { blockPadding } from "@/lib/backup/tar/block-padding";
import { concatBytes } from "@/lib/backup/tar/concat-bytes";
import { TAR_BLOCK } from "@/lib/backup/tar/tar-types";
import type { TarEntry } from "./tar-entry";

const END_MARKER_BLOCKS = 2;
const DEFAULT_MTIME = 0;

// A ustar archive: each entry is a header block, its bytes padded to 512, then two zero blocks at the end.
export function buildTarArchive(entries: readonly TarEntry[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const entry of entries) {
    parts.push(buildTarHeader(entry.name, entry.bytes.byteLength, entry.mtimeSeconds ?? DEFAULT_MTIME));
    parts.push(entry.bytes);
    const pad = blockPadding(entry.bytes.byteLength);
    if (pad > 0) parts.push(new Uint8Array(pad));
  }
  parts.push(new Uint8Array(END_MARKER_BLOCKS * TAR_BLOCK));
  return concatBytes(parts);
}
