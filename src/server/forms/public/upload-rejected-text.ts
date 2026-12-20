import { FORM_UPLOAD_TYPES } from "@/lib/uploads/form-upload-types";
import type { UploadLimits } from "./upload-limits";

// The reason shown under a file question whose file failed the type or size check. A question that sets nothing keeps the
// old wording: "Upload a PDF, PNG, JPEG, DOCX or XLSX under 25 MB."
export function uploadRejectedText(limits: UploadLimits): string {
  if (limits.types === null) return "Upload a PDF, PNG, JPEG, DOCX or XLSX under " + limits.maxMb + " MB.";
  const words = FORM_UPLOAD_TYPES.filter((type) => limits.types?.includes(type.mime)).map((type) => type.label);
  const list = words.length <= 1 ? words.join("") : words.slice(0, -1).join(", ") + " or " + words[words.length - 1];
  return "Upload a " + list + " file under " + limits.maxMb + " MB.";
}
