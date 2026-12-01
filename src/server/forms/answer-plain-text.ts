import type { FormFieldType } from "@/generated/prisma/enums";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

const STORED_CODE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;
const CODE_TYPES: readonly FormFieldType[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN", "HIDDEN"];

// One typed or chosen text answer as shown: a day as "12 May 2005", a stored code on a choice, dropdown or hidden question as words;
// anything else exactly as typed.
export function answerPlainText(value: string, type?: FormFieldType): string {
  if (isRealDayKey(value)) return formatDayKey(value);
  return type && CODE_TYPES.includes(type) && STORED_CODE.test(value) ? humanizeEnum(value) : value;
}
