import { encodeRgbaPng } from "./encode-rgba-png";
import { pngRefusal } from "./png-refusal";
import { UPNG } from "./upng";

// Decodes the rebuilt PNG to RGBA pixels and writes them out again as 8-bit RGBA. Only the pixels survive, not the file the signer sent.
export function reencodePng(clean: Uint8Array): Uint8Array {
  const buffer = clean.buffer.slice(clean.byteOffset, clean.byteOffset + clean.byteLength) as ArrayBuffer;
  let encoded: Uint8Array;
  try {
    const image = UPNG.decode(buffer);
    const [frame] = UPNG.toRGBA8(image);
    if (!frame || frame.byteLength !== image.width * image.height * 4) throw new Error("Unexpected pixel data.");
    encoded = encodeRgbaPng(image.width, image.height, new Uint8Array(frame));
  } catch {
    throw pngRefusal();
  }
  return encoded;
}
