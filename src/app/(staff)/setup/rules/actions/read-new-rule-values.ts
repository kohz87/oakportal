import { deriveMilestoneKey } from "../_lib/derive-milestone-key";
import { deriveRuleCode } from "../_lib/derive-rule-code";
import { MILESTONE_TYPE_OPTIONS } from "../_lib/milestone-options";
import type { NewRuleValues } from "../_lib/new-rule-values";
import { pickOption } from "../_lib/pick-option";
import { RECURRENCE_KIND_OPTIONS } from "../_lib/recurrence-draft";
import { SIMPLE_KIND_OPTIONS, SIMPLE_SOURCE_OPTIONS } from "../_lib/simple-expression-draft";
import { readFormText } from "../../../_shared/read-form-text";

// Reads the New rule form. Unknown choices fall back to a default; the date rule is validated later.
export function readNewRuleValues(formData: FormData): NewRuleValues {
  return {
    code: readFormText(formData, "code") || deriveRuleCode(readFormText(formData, "name")),
    name: readFormText(formData, "name"),
    description: readFormText(formData, "description"),
    recurrence: {
      kind: pickOption(RECURRENCE_KIND_OPTIONS, readFormText(formData, "recurrenceKind"), "ANNUALLY"),
      interval: readFormText(formData, "recurrenceInterval") || "1",
    },
    milestoneKey: readFormText(formData, "milestoneKey") || deriveMilestoneKey(readFormText(formData, "milestoneName")),
    milestoneName: readFormText(formData, "milestoneName"),
    milestoneType: pickOption(MILESTONE_TYPE_OPTIONS, readFormText(formData, "milestoneType"), "STATUTORY"),
    simple: {
      kind: pickOption(SIMPLE_KIND_OPTIONS, readFormText(formData, "expressionKind"), "DAY_OF_MONTH"),
      day: readFormText(formData, "day"),
      month: readFormText(formData, "month"),
      source: pickOption(SIMPLE_SOURCE_OPTIONS, readFormText(formData, "sourceField"), "financialYearEnd"),
      amount: readFormText(formData, "amount"),
    },
  };
}
