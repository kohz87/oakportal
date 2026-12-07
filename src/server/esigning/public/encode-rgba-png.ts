import { deflateSync } from "node:zlib";
import { encodePngChunk, PNG_SIGNATURE } from "./png-chunk";
import { concatBytes } from "@/lib/backup/tar/concat-bytes";

const BYTES_PER_PIXEL = 4;

// Writes 8-bit RGBA, non-interlaced PNG from raw pixels. Each scanline uses filter type 0 (none).
export function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const stride = width * BYTES_PER_PIXEL;
  const raw = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8; // bit depth
  header[9] = 6; // colour type: RGBA
  return concatBytes([
    PNG_SIGNATURE,
    encodePngChunk({ type: "IHDR", data: header }),
    encodePngChunk({ type: "IDAT", data: deflateSync(raw, { level: 9 }) }),
    encodePngChunk({ type: "IEND", data: new Uint8Array(0) }),
  ]);
}
