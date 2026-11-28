import { ValidationError } from "@/lib/errors";
import { readUploadFile } from "@/lib/uploads/read-upload-file";
import type { UploadFile } from "@/lib/uploads/upload-file";
import { fileInputName } from "./file-input-name";
import type { PublicFormField } from "./public-form-view";

export interface AttachedUpload {
  fieldKey: string;
  file: UploadFile;
}

export interface AttachedUploads {
  uploads: AttachedUpload[];
  /** Keys of the file questions whose file failed the type or size check (the file is never stored). */
  rejected: string[];
}

// The files attached to a posted form, one per file question. With onlyKey set, only that question is read.
// A question with no file attached is skipped. A file that fails the checks is not thrown: its question key is listed in
// rejected, so the caller can still save the answers typed in the same post.
export async function readAttachedUploads(
  form: FormData,
  fields: readonly PublicFormField[],
  onlyKey: string | null,
): Promise<AttachedUploads> {
  const uploads: AttachedUpload[] = [];
  const rejected: string[] = [];
  for (const field of fields) {
    if (field.type !== "FILE_UPLOAD") continue;
    if (onlyKey !== null && field.key !== onlyKey) continue;
    const entry = form.get(fileInputName(field.key));
    if (!(entry instanceof File) || entry.size === 0) continue;
    try {
      uploads.push({ fieldKey: field.key, file: await readUploadFile(entry) });
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      rejected.push(field.key);
    }
  }
  return { uploads, rejected };
}
