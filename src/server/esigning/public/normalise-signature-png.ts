import { buildCleanPng } from "./build-clean-png";
import { checkPngHeader } from "./check-png-header";
import { readPngChunks } from "./read-png-chunks";
import { reencodePng } from "./reencode-png";
import { rejectAnimationChunks } from "./reject-animation-chunks";

// Turns a drawn signature into a clean PNG that is safe to decode at completion.
// Accepts only 8-bit RGBA, non-interlaced images up to 2000 x 1000 with no animation chunks.
// Anything else, including truncated or corrupt data, throws ValidationError.
export function normaliseSignaturePng(bytes: Uint8Array): Uint8Array {
  const chunks = readPngChunks(bytes);
  checkPngHeader(chunks);
  rejectAnimationChunks(chunks);
  return reencodePng(buildCleanPng(chunks));
}
