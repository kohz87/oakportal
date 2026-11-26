import { readJpegSize } from "./jpeg-size";
import { readPngSize, type PixelSize } from "./png-size";

// Size in pixels of a PNG or JPEG. Zero when the header cannot be read; the file is still kept.
export function readImageSize(kind: "PNG" | "JPEG", bytes: Uint8Array): PixelSize {
  const size = kind === "PNG" ? readPngSize(bytes) : readJpegSize(bytes);
  return size ?? { width: 0, height: 0 };
}
