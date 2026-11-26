import type { FormFieldType } from "@/generated/prisma/enums";

// Field types that only display content. They never take an answer.
export const DISPLAY_ONLY_TYPES: readonly FormFieldType[] = ["PARAGRAPH", "HTML", "PAGE_BREAK"];

export function isAnswerable(type: FormFieldType): boolean {
  return !DISPLAY_ONLY_TYPES.includes(type);
}
