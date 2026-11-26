import type { FormFieldType } from "@/generated/prisma/enums";

// One stored answer as plain text: text as is, uploaded files as a count, other lists (multiple choice) joined, an ID
// number as its stored mask.
export function responseAnswerText(value: unknown, type?: FormFieldType): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    if (value.length === 0) return "";
    if (type === "FILE_UPLOAD") return value.length + (value.length === 1 ? " file" : " files");
    return value.filter((entry) => typeof entry === "string").join(", ");
  }
  if (value && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") return (value as { masked: string }).masked;
  return "";
}
