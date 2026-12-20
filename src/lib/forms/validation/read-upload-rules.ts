// The upload rules of a file field: the size limit in MB (none when missing or out of range), multiple files, the allowed
// MIME types (at most 20) and the file name template (cut at 240).
import { readInt } from "@/lib/forms/read-json/read-int";
import { readStringList } from "@/lib/forms/read-json/read-string-list";
import { readText } from "@/lib/forms/read-json/read-text";
import type { UploadRules } from "@/lib/forms/validation/field-validation";

export function readUploadRules(v: Record<string, unknown>): UploadRules {
  return {
    maxFileSizeMb: readInt(v.maxFileSizeMb, { min: 1, max: 100, over: "drop" }),
    allowMultipleFiles: v.allowMultipleFiles === true,
    allowedMimeTypes: readStringList(v.allowedMimeTypes, { maxItems: 20, maxLength: 120 }),
    uploadFileNameTemplate: readText(v.uploadFileNameTemplate, 240, "cut"),
  };
}
