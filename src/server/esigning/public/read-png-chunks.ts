import { crc32 } from "node:zlib";
import { pngRefusal } from "./png-refusal";
import type { PngChunk } from "./png-chunk";

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const CHUNK_OVERHEAD = 12;

// Splits a PNG into its chunks. Every length and CRC is checked; the list must end with IEND.
// A truncated or garbage file throws ValidationError.
export function readPngChunks(bytes: Uint8Array): PngChunk[] {
  if (bytes.byteLength < SIGNATURE.length || !SIGNATURE.every((b, i) => bytes[i] === b)) throw pngRefusal();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: PngChunk[] = [];
  let offset = SIGNATURE.length;
  for (;;) {
    if (offset + CHUNK_OVERHEAD > bytes.byteLength) throw pngRefusal();
    const length = view.getUint32(offset);
    const end = offset + CHUNK_OVERHEAD + length;
    if (end > bytes.byteLength) throw pngRefusal();
    const type = String.fromCharCode(bytes[offset + 4]!, bytes[offset + 5]!, bytes[offset + 6]!, bytes[offset + 7]!);
    if (!/^[A-Za-z]{4}$/.test(type)) throw pngRefusal();
    const crcOffset = offset + 8 + length;
    if (crc32(bytes.subarray(offset + 4, crcOffset)) !== view.getUint32(crcOffset)) throw pngRefusal();
    chunks.push({ type, data: bytes.slice(offset + 8, crcOffset) });
    offset = end;
    if (type === "IEND") return chunks;
  }
}
