import { ValidationError } from "@/lib/errors";
import type { UploadFile } from "@/lib/uploads/upload-file";
import { fileInputName } from "./file-input-name";
import type { PublicFormField } from "./public-form-view";
import { readFormUploadFile } from "./read-form-upload-file";
import { uploadLimits } from "./upload-limits";

export interface AttachedUpload {
  fieldKey: string;
  file: UploadFile;
}

export interface AttachedUploads {
  uploads: AttachedUpload[];
  /** Keys of the file questions whose file failed the type, size or count check (nothing is stored for them). */
  rejected: string[];
}

// The files attached to a posted form. Each file question has its own limits (size, types, one file or several). With onlyKey
// set, only that question is read. A question with no file attached is skipped. A file that fails the checks is not thrown:
// its question key is listed in rejected and none of that question's files is stored, so the caller can still save the
// answers typed in the same post. keptCounts is how many files the draft already keeps per question (for the several-files limit).
export async function readAttachedUploads(
  form: FormData,
  fields: readonly PublicFormField[],
  onlyKey: string | null,
  keptCounts: Readonly<Record<string, number>> = {},
): Promise<AttachedUploads> {
  const uploads: AttachedUpload[] = [];
  const rejected: string[] = [];
  for (const field of fields) {
    if (field.type !== "FILE_UPLOAD") continue;
    if (onlyKey !== null && field.key !== onlyKey) continue;
    const entries = form.getAll(fileInputName(field.key)).filter((entry) => entry instanceof File && entry.size > 0);
    if (entries.length === 0) continue;
    const limits = uploadLimits(field.validation);
    // A single-file question takes one file; a several-files question takes up to its limit, counting the files already kept.
    const room = limits.multiple ? limits.maxFiles - (keptCounts[field.key] ?? 0) : 1;
    if (entries.length > room) {
      rejected.push(field.key);
      continue;
    }
    try {
      const files: UploadFile[] = [];
      for (const entry of entries) files.push(await readFormUploadFile(entry, limits));
      uploads.push(...files.map((file) => ({ fieldKey: field.key, file })));
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      rejected.push(field.key);
    }
  }
  return { uploads, rejected };
}
