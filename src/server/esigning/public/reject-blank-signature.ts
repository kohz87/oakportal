import { ValidationError } from "@/lib/errors";
import { UPNG } from "./upng";

const MIN_INK_PIXELS = 30;
const MIN_ALPHA = 32;

// Refuses a signature picture with (almost) no ink: a tap with no stroke leaves a fully transparent canvas.
// Takes the clean PNG from normaliseSignaturePng and counts visible pixels.
export function rejectBlankSignature(png: Uint8Array): void {
  const buffer = png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength) as ArrayBuffer;
  const [frame] = UPNG.toRGBA8(UPNG.decode(buffer));
  const pixels = new Uint8Array(frame ?? new ArrayBuffer(0));
  let ink = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if ((pixels[i] ?? 0) >= MIN_ALPHA) ink += 1;
  }
  if (ink < MIN_INK_PIXELS) {
    throw new ValidationError("The signature is blank.", { signature: ["Draw or type your signature before you sign."] });
  }
}
