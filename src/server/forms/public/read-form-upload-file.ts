// Reads one file posted to a file question and checks it against the question's limits: present, within the size limit, and
// really one of the question's types (by its content). Every failure is a ValidationError on the file.
import { ValidationError } from "@/lib/errors";
import { detectFormUploadType } from "@/lib/uploads/detect-form-upload-type";
import type { UploadFile } from "@/lib/uploads/upload-file";
import { uploadTypeAllowed } from "@/lib/uploads/upload-type-allowed";
import type { UploadLimits } from "./upload-limits";
import { uploadRejectedText } from "./upload-rejected-text";

export async function readFormUploadFile(entry: FormDataEntryValue | null, limits: UploadLimits): Promise<UploadFile> {
  if (!(entry instanceof File) || entry.size === 0) {
    throw new ValidationError("Choose a file to upload.", { file: ["Choose a file to upload."] });
  }
  if (entry.size > limits.maxBytes) {
    const message = "The file is larger than " + limits.maxMb + " MB.";
    throw new ValidationError(message, { file: [message] });
  }
  const bytes = new Uint8Array(await entry.arrayBuffer());
  const type = await detectFormUploadType(bytes, entry.name);
  if (!type || !uploadTypeAllowed(type, limits.types)) {
    const message = uploadRejectedText(limits);
    throw new ValidationError(message, { file: [message] });
  }
  return { name: entry.name.trim().slice(0, 200) || "upload", type, bytes };
}
