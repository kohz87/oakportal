import { concatBytes } from "@/lib/backup/tar/concat-bytes";
import { encodePngChunk, PNG_SIGNATURE, type PngChunk } from "./png-chunk";
import { pngRefusal } from "./png-refusal";

// Rebuilds the image from its signature, IHDR, every IDAT and IEND. Ancillary chunks (text, colour profiles) are dropped.
export function buildCleanPng(chunks: PngChunk[]): Uint8Array {
  const header = chunks[0];
  if (!header) throw pngRefusal();
  const dataChunks = chunks.filter((chunk) => chunk.type === "IDAT");
  if (dataChunks.length === 0) throw pngRefusal();
  return concatBytes([
    PNG_SIGNATURE,
    encodePngChunk(header),
    ...dataChunks.map((chunk) => encodePngChunk(chunk)),
    encodePngChunk({ type: "IEND", data: new Uint8Array(0) }),
  ]);
}
