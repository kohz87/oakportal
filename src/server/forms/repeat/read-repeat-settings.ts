import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { RepeatSettings } from "./repeat-types";

// Maps the base validation reader's repeat keys into RepeatSettings without re-implementing clamps or defaults.
export function readRepeatSettings(validation: unknown): RepeatSettings {
  const v = readFieldValidation(validation);
  const totalKey = v.repeatTotalFieldKey?.trim() ?? "";
  return {
    minItems: v.repeatMinItems,
    maxItems: v.repeatMaxItems,
    addLabel: v.repeatAddLabel,
    itemLabel: v.repeatItemLabel,
    total: totalKey
      ? {
          fieldKey: totalKey,
          label: v.repeatTotalLabel,
          suffix: v.repeatTotalSuffix,
          target: v.repeatTotalTarget,
        }
      : null,
  };
}
