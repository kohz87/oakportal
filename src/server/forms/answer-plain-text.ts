import type { FormFieldType } from "@/generated/prisma/enums";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import type { ChoiceText } from "./answer-choices";
import { matchChoice } from "./match-choice";

const STORED_CODE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;
const CODE_TYPES: readonly FormFieldType[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN", "HIDDEN"];

// One typed or chosen text answer as shown: on a choice, dropdown or hidden question the form's own choice wording (found in the
// question's choices), else a stored code as words; a day as "12 May 2005"; anything else exactly as typed.
export function answerPlainText(value: string, type?: FormFieldType, choices: readonly ChoiceText[] = []): string {
  const isCodeType = type !== undefined && CODE_TYPES.includes(type);
  if (isCodeType) {
    const own = matchChoice(value, choices);
    if (own !== null) return own;
  }
  if (isRealDayKey(value)) return formatDayKey(value);
  return isCodeType && STORED_CODE.test(value) ? humanizeEnum(value) : value;
}
