// The kind of an old Office file (a Compound File Binary): "doc" when its directory has a WordDocument stream, "xls" when it has
// a Workbook or Book stream, else null. Reads only the directory entries (found by the header's pointer, wherever they are in the
// file), byte by byte; the file is never turned into a string.
const SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const HEADER_BYTES = 512;
const ENTRY_BYTES = 128;
// The directory is read where the header says it starts; the first 512 entries are enough to find the Word or Excel stream.
const MAX_ENTRIES = 512;

export function readCfbKind(bytes: Uint8Array): "doc" | "xls" | null {
  if (bytes.length < HEADER_BYTES) return null;
  for (let i = 0; i < SIGNATURE.length; i++) if (bytes[i] !== SIGNATURE[i]) return null;
  // Header: the sector size as a power of two at +30 (9 = 512 bytes, 12 = 4096) and the first directory sector at +48.
  const sectorSize = bytes[30]! + bytes[31]! * 256 === 12 ? 4096 : 512;
  const firstSector = (bytes[48]! | (bytes[49]! << 8) | (bytes[50]! << 16) | (bytes[51]! << 24)) >>> 0;
  const start = (firstSector + 1) * sectorSize;
  const end = Math.min(bytes.length, start + MAX_ENTRIES * ENTRY_BYTES);
  for (let entry = start; entry + ENTRY_BYTES <= end; entry += ENTRY_BYTES) {
    // The name length in bytes at +64 includes the two-byte terminator; the name is UTF-16LE at +0.
    const nameBytes = bytes[entry + 64]! + bytes[entry + 65]! * 256;
    if (nameBytes < 2 || nameBytes > 64) continue;
    let name = "";
    for (let i = 0; i < nameBytes - 2; i += 2) name += String.fromCharCode(bytes[entry + i]! | (bytes[entry + i + 1]! << 8));
    if (name === "WordDocument") return "doc";
    if (name === "Workbook" || name === "Book") return "xls";
  }
  return null;
}
