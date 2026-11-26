import type { FormFieldType } from "@/generated/prisma/enums";

export const FIELD_TYPE_LABEL: Record<FormFieldType, string> = {
  SHORT_TEXT: "Short text",
  LONG_TEXT: "Long text",
  SINGLE_CHOICE: "Single choice",
  MULTIPLE_CHOICE: "Multiple choice",
  DROPDOWN: "Dropdown",
  FILE_UPLOAD: "File upload",
  SIGNATURE: "Signature",
  PARAGRAPH: "Paragraph",
  HTML: "HTML",
  PAGE_BREAK: "Page break",
  HIDDEN: "Hidden",
  COMPANY_NAME_CHECK: "Company name check",
};

// The types a question can be built as, in the order the builder offers them.
export const FIELD_TYPE_OPTIONS = (Object.keys(FIELD_TYPE_LABEL) as FormFieldType[]).map((value) => ({
  value,
  label: FIELD_TYPE_LABEL[value],
}));

// Types that take a list of choices.
export const CHOICE_TYPES: readonly FormFieldType[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];
