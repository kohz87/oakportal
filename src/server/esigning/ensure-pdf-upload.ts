import { fileTypeFromBuffer } from "file-type";
import { ValidationError } from "@/lib/errors";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";

export const MAX_ENVELOPE_UPLOAD_BYTES = MAX_UPLOAD_BYTES;

// An uploaded envelope document must be a PDF of at most 25 MB. The type is read from the bytes, never the name.
export async function ensurePdfUpload(bytes: Uint8Array): Promise<void> {
  if (bytes.byteLength === 0) throw new ValidationError("The file is empty.", { file: ["The file is empty."] });
  if (bytes.byteLength > MAX_ENVELOPE_UPLOAD_BYTES) {
    throw new ValidationError("The file is larger than 25 MB.", { file: ["Choose a file of 25 MB or less."] });
  }
  const found = await fileTypeFromBuffer(bytes);
  if (found?.mime !== "application/pdf") {
    throw new ValidationError("Only PDF files can be signed here. Convert the file to PDF first.", {
      file: ["This file is not a PDF."],
    });
  }
}
