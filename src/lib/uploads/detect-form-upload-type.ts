// The real type of a form upload, read from its bytes. The browser's type and the file name are never trusted for a type (the
// name only decides a CSV, which has no signature). Returns null when the content is not a type a form can take.
import { fileTypeFromBuffer } from "file-type";
import { ACCEPTED_UPLOAD_TYPES } from "./accepted-upload-types";
import { looksLikeCsv } from "./looks-like-csv";
import { readCfbKind } from "./read-cfb-kind";

const HEIC_TYPES = ["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"];

export async function detectFormUploadType(bytes: Uint8Array, fileName: string): Promise<string | null> {
  const old = readCfbKind(bytes);
  if (old === "doc") return "application/msword";
  if (old === "xls") return "application/vnd.ms-excel";
  const found = await fileTypeFromBuffer(bytes);
  if (!found) return looksLikeCsv(bytes, fileName) ? "text/csv" : null;
  if (ACCEPTED_UPLOAD_TYPES.includes(found.mime)) return found.mime;
  if (HEIC_TYPES.includes(found.mime)) return "image/heic";
  return null;
}
