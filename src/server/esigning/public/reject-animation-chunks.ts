import { pngRefusal } from "./png-refusal";
import type { PngChunk } from "./png-chunk";

const ANIMATION_CHUNKS = new Set(["acTL", "fcTL", "fdAT"]);

// An animated PNG (APNG) can declare more frames than its first one; a signature is a single still image.
export function rejectAnimationChunks(chunks: PngChunk[]): void {
  if (chunks.some((chunk) => ANIMATION_CHUNKS.has(chunk.type))) throw pngRefusal("Animated signatures are not accepted.");
}
