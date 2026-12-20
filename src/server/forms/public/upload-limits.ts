// The upload rules of one file question: its size limit (25 MB at most, 25 MB when unset or out of range), the file types it
// takes (null for the five defaults), and whether several files may be kept (10 at most). Imported types are read as stored.
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { foldMimeTypes } from "@/lib/uploads/fold-mime-types";

export interface UploadLimits {
  maxBytes: number;
  maxMb: number;
  types: string[] | null;
  multiple: boolean;
  maxFiles: number;
}

const DEFAULT_MB = 25;

export function uploadLimits(rules: FieldValidation | undefined): UploadLimits {
  const size: unknown = rules?.maxFileSizeMb;
  const maxMb = typeof size === "number" && size >= 1 && size <= 100 ? Math.min(size, DEFAULT_MB) : DEFAULT_MB;
  const offered: unknown[] = Array.isArray(rules?.allowedMimeTypes) ? rules.allowedMimeTypes : [];
  const names = foldMimeTypes(offered).known;
  const multiple = rules?.allowMultipleFiles === true;
  return {
    maxBytes: maxMb * 1024 * 1024,
    maxMb,
    types: names.length > 0 ? names : null,
    multiple,
    maxFiles: multiple ? 10 : 1,
  };
}
