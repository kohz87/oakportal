import { FORM_UPLOAD_TYPES } from "@/lib/uploads/form-upload-types";
import { FORM_MAX_BODY_BYTES } from "@/server/forms/public/form-body-limit";
import type { UploadLimits } from "@/server/forms/public/upload-limits";

// The plain line saying which files are taken and how big.
export function publicFileHelperText(limits: UploadLimits): string {
  const kinds =
    limits.types === null
      ? "PDF, PNG, JPEG, DOCX or XLSX"
      : FORM_UPLOAD_TYPES.filter((type) => limits.types?.includes(type.mime))
          .map((type) => type.label)
          .join(", ")
          .replace(/, ([^,]*)$/, " or $1");
  const size = "up to " + limits.maxMb + " MB" + (limits.multiple ? " each" : "");
  const count = limits.multiple ? " Up to " + limits.maxFiles + " files; one upload can hold " + FORM_MAX_BODY_BYTES / (1024 * 1024) + " MB at most." : "";
  return kinds + ", " + size + "." + count + (limits.types === null ? " A phone photo works." : "");
}
