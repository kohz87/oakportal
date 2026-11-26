import { crc32 } from "node:zlib";

export interface PngChunk {
  type: string;
  data: Uint8Array;
}

export const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Serialises one chunk: its length, type, data, then the CRC-32 of the type and data.
export function encodePngChunk(chunk: PngChunk): Uint8Array {
  const length = chunk.data.byteLength;
  const out = new Uint8Array(12 + length);
  const view = new DataView(out.buffer);
  view.setUint32(0, length);
  for (let i = 0; i < 4; i++) out[4 + i] = chunk.type.charCodeAt(i);
  out.set(chunk.data, 8);
  view.setUint32(8 + length, crc32(out.subarray(4, 8 + length)));
  return out;
}
