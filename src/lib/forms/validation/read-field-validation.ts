// Reads a whole FormField.validation value into one flat object with every key set (the default when absent). Any input
// that is not a record reads as all defaults; the input is not changed.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readChoiceRules } from "@/lib/forms/validation/read-choice-rules";
import { readDateRules } from "@/lib/forms/validation/read-date-rules";
import { readDefaultRules } from "@/lib/forms/validation/read-default-rules";
import { readInfoRules } from "@/lib/forms/validation/read-info-rules";
import { readRepeatRules } from "@/lib/forms/validation/read-repeat-rules";
import { readTextRules } from "@/lib/forms/validation/read-text-rules";
import { readTooltipRules } from "@/lib/forms/validation/read-tooltip-rules";
import { readUploadRules } from "@/lib/forms/validation/read-upload-rules";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

export function readFieldValidation(raw: unknown): FieldValidation {
  const v = asJsonRecord(raw);
  return {
    ...readTextRules(v),
    ...readDateRules(v),
    ...readUploadRules(v),
    ...readChoiceRules(v),
    ...readTooltipRules(v),
    ...readInfoRules(v),
    ...readRepeatRules(v),
    ...readDefaultRules(v),
  };
}
