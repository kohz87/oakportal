import { fileTypeFromBuffer } from "file-type";
import { ACCEPTED_UPLOAD_TYPES } from "./accepted-upload-types";

// The real type of the bytes, read from their content. The file name and the browser's type are never trusted.
// Returns null when the content is not one of the accepted types.
export async function detectUploadType(bytes: Uint8Array): Promise<string | null> {
  const found = await fileTypeFromBuffer(bytes);
  if (!found) return null;
  return ACCEPTED_UPLOAD_TYPES.includes(found.mime) ? found.mime : null;
}
