import { pngRefusal } from "./png-refusal";
import type { PngChunk } from "./png-chunk";

export const MAX_SIGNATURE_WIDTH = 2000;
export const MAX_SIGNATURE_HEIGHT = 1000;

// The first chunk must be a 13-byte IHDR for an 8-bit RGBA, non-interlaced image within the size cap.
export function checkPngHeader(chunks: PngChunk[]): void {
  const header = chunks[0];
  if (!header || header.type !== "IHDR" || header.data.byteLength !== 13) throw pngRefusal();
  const view = new DataView(header.data.buffer, header.data.byteOffset, header.data.byteLength);
  const width = view.getUint32(0);
  const height = view.getUint32(4);
  if (width < 1 || height < 1 || width > MAX_SIGNATURE_WIDTH || height > MAX_SIGNATURE_HEIGHT) {
    throw pngRefusal("The signature image is too large.");
  }
  const depth = header.data[8];
  const colour = header.data[9];
  const compression = header.data[10];
  const filter = header.data[11];
  const interlace = header.data[12];
  if (depth !== 8 || colour !== 6 || compression !== 0 || filter !== 0 || interlace !== 0) throw pngRefusal();
}
