import type { FormFieldType } from "@/generated/prisma/client";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

const STORED_CODE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;
const CODE_FIELDS: readonly FormFieldType[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN", "HIDDEN"];

// What one stored answer shows on screen. ID numbers show their stored mask; file answers show a count; a day such as
// "2005-05-12" shows as "12 May 2005". A stored code such as "exempt_private_limited" shows as words only for a choice,
// dropdown or hidden field; what a person typed into a text box is shown exactly as typed.
export function answerDisplay(value: unknown, field?: { type: FormFieldType }): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") {
    if (isRealDayKey(value)) return formatDayKey(value);
    return field && CODE_FIELDS.includes(field.type) && STORED_CODE.test(value) ? humanizeEnum(value) : value;
  }
  if (Array.isArray(value)) return value.length === 0 ? "" : value.length + (value.length === 1 ? " file" : " files");
  if (typeof value === "object" && "masked" in value && typeof (value as { masked: unknown }).masked === "string") {
    return (value as { masked: string }).masked;
  }
  return "";
}
