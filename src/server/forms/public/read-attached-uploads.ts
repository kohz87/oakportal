import { readUploadFile } from "@/lib/uploads/read-upload-file";
import type { UploadFile } from "@/lib/uploads/upload-file";
import { fileInputName } from "./file-input-name";
import type { PublicFormField } from "./public-form-view";

export interface AttachedUpload {
  fieldKey: string;
  file: UploadFile;
}

// The files attached to a posted form, one per file question. With onlyKey set, only that question is read.
// A question with no file attached is skipped; a file that fails the checks throws a ValidationError.
export async function readAttachedUploads(
  form: FormData,
  fields: readonly PublicFormField[],
  onlyKey: string | null,
): Promise<AttachedUpload[]> {
  const uploads: AttachedUpload[] = [];
  for (const field of fields) {
    if (field.type !== "FILE_UPLOAD") continue;
    if (onlyKey !== null && field.key !== onlyKey) continue;
    const entry = form.get(fileInputName(field.key));
    if (!(entry instanceof File) || entry.size === 0) continue;
    uploads.push({ fieldKey: field.key, file: await readUploadFile(entry) });
  }
  return uploads;
}
