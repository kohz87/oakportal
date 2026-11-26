import { ValidationError } from "@/lib/errors";
import { readJpegSize } from "@/server/vault/jpeg-size";
import { readPngSize, type PixelSize } from "@/server/vault/png-size";
import { MAX_IMAGE_PIXELS } from "./financial-constants";

// The pixel size of an image about to be merged, read from its header. Refuses an unreadable header and a picture over
// the limit, before anything decodes it: the PDF library decodes a whole picture in memory, however small the file is.
export function readMergeImageSize(name: string, bytes: Uint8Array, kind: "PNG" | "JPEG"): PixelSize {
  const size = kind === "PNG" ? readPngSize(bytes) : readJpegSize(bytes);
  if (!size || size.width < 1 || size.height < 1) {
    throw new ValidationError(name + " could not be read as an image.", { files: ["Could not read this image."] });
  }
  if (size.width * size.height > MAX_IMAGE_PIXELS) {
    const megapixels = Math.round(MAX_IMAGE_PIXELS / 1_000_000);
    throw new ValidationError(
      name + " is " + size.width + " x " + size.height + " pixels, which is too large to merge (at most " + megapixels + " megapixels per image).",
      { files: ["Image is too large to merge."] },
    );
  }
  return size;
}
