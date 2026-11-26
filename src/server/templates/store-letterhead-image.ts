import { fileTypeFromBuffer } from "file-type";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";

export type LetterheadImageUpload = { name: string; bytes: Uint8Array };

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg"]);

// Stores a letterhead header or footer image after checking its real type (PNG or JPEG) and size.
export async function storeLetterheadImage(ctx: Ctx, upload: LetterheadImageUpload) {
  if (upload.bytes.byteLength === 0 || upload.bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new ValidationError("Letterhead images must be between 1 byte and 5 MB.", { image: ["Choose a smaller image."] });
  }
  const type = await fileTypeFromBuffer(upload.bytes);
  if (!type || !ALLOWED_MIME.has(type.mime)) {
    throw new ValidationError("Letterhead images must be PNG or JPEG.", { image: ["Use a PNG or JPEG image."] });
  }
  return storeFile(ctx, { name: upload.name, mimeType: type.mime, bytes: upload.bytes });
}
