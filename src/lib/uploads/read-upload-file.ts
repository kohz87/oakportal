import { ValidationError } from "@/lib/errors";
import { detectUploadType } from "./detect-upload-type";
import { validateUploadSize } from "./validate-upload-size";
import type { UploadFile } from "./upload-file";

// Reads one uploaded form file and checks it: present, within 25 MB, and really a PDF, PNG, JPEG, DOCX or XLSX.
export async function readUploadFile(entry: FormDataEntryValue | null): Promise<UploadFile> {
  if (!(entry instanceof File) || entry.size === 0) {
    throw new ValidationError("Choose a file to upload.", { file: ["Choose a file to upload."] });
  }
  if (!validateUploadSize(entry.size)) {
    throw new ValidationError("The file is larger than 25 MB.", { file: ["The file is larger than 25 MB."] });
  }
  const bytes = new Uint8Array(await entry.arrayBuffer());
  const type = await detectUploadType(bytes);
  if (!type) {
    const message = "Upload a PDF, PNG, JPEG, DOCX or XLSX file.";
    throw new ValidationError(message, { file: [message] });
  }
  return { name: entry.name.trim().slice(0, 200) || "upload", type, bytes };
}
