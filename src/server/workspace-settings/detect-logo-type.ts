import { fileTypeFromBuffer } from "file-type";
import { ValidationError } from "@/lib/errors";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

// The real type of a logo, read from its bytes (never from the file name): PNG or JPEG, at most 2 MB.
export async function detectLogoType(bytes: Uint8Array): Promise<"image/png" | "image/jpeg"> {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_LOGO_BYTES) {
    throw new ValidationError("The logo must be between 1 byte and 2 MB.", { logo: ["Choose a smaller image."] });
  }
  const type = await fileTypeFromBuffer(bytes);
  const mime = type?.mime;
  if (mime !== "image/png" && mime !== "image/jpeg") {
    throw new ValidationError("The logo must be a PNG or JPEG image.", { logo: ["Use a PNG or JPEG image."] });
  }
  return mime;
}
