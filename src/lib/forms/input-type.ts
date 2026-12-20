// The input types a form field can carry: Oakcloud's shortInputTypeSchema, as stored. Only an exact match is read; anything
// else (no trimming, no case folding, not a string) reads as null, which means a plain field.
export const FORM_INPUT_TYPES = [
  "text",
  "email",
  "phone",
  "number",
  "date",
  "time_timezone",
  "shareholding_list",
  "position_list",
  "info_text",
  "info_image",
  "info_url",
  "info_heading_1",
  "info_heading_2",
  "info_heading_3",
  "info_faq",
  "repeat_start",
  "repeat_end",
  "block_divider",
] as const;

export type FormInputType = (typeof FORM_INPUT_TYPES)[number];

export function readInputType(raw: unknown): FormInputType | null {
  return typeof raw === "string" && (FORM_INPUT_TYPES as readonly string[]).includes(raw) ? (raw as FormInputType) : null;
}
