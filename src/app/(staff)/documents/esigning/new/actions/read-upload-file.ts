import { ValidationError } from "@/lib/errors";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from "./upload-limits";
import { detectUploadType } from "@/lib/uploads/detect-upload-type";

export interface UploadedFile {
  name: string;
  type: string;
  bytes: Uint8Array;
}

// Reads the file from the form, checks its size, and checks its real type (from the bytes) against the allowed list.
export async function readUploadFile(value: FormDataEntryValue | null): Promise<UploadedFile> {
  if (!(value instanceof File) || value.size === 0) throw new ValidationError("Choose a file to upload.");
  if (value.size > MAX_UPLOAD_BYTES) throw new ValidationError("That file is larger than 25 MB.");
  const bytes = new Uint8Array(await value.arrayBuffer());
  const type = await detectUploadType(bytes);
  if (!type || !ALLOWED_UPLOAD_TYPES.includes(type)) {
    throw new ValidationError("Only PDF files can be signed. Convert Word or Excel files to PDF first.");
  }
  return { name: value.name.slice(0, 200), type, bytes };
}
