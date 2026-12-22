// The choice rules of a choice or dropdown field: inline and chip layout, the minimum number of ticked options, the custom
// option switch, the options taken from a repeat section and the name check mode.
import { readEnum } from "@/lib/forms/read-json/read-enum";
import { readStringList } from "@/lib/forms/read-json/read-string-list";
import { readText } from "@/lib/forms/read-json/read-text";
import type { ChoiceRules } from "@/lib/forms/validation/field-validation";

export function readChoiceRules(v: Record<string, unknown>): ChoiceRules {
  const minimum = typeof v.minSelectedOptions === "number" && Number.isInteger(v.minSelectedOptions) && v.minSelectedOptions >= 1
    ? v.minSelectedOptions
    : null;
  return {
    choiceInlineRight: v.choiceInlineRight === true,
    choiceLayout: readEnum(v.choiceLayout, ["list", "chips", "row"] as const, "list"),
    minSelectedOptions: minimum,
    allowCustomOption: v.allowCustomOption === true,
    optionsFromRepeatFieldKey: readText(v.optionsFromRepeatFieldKey, 120, "drop"),
    optionsFromRepeatFieldIdKey: readText(v.optionsFromRepeatFieldIdKey, 120, "drop"),
    optionsFromRepeatKindKey: readText(v.optionsFromRepeatKindKey, 120, "drop"),
    optionsFromRepeatRoleKeys: readStringList(v.optionsFromRepeatRoleKeys, { maxItems: 3, maxLength: 120 }),
    nameCheckMode: readEnum(v.nameCheckMode, ["strict", "advisory"] as const, "strict"),
  };
}
