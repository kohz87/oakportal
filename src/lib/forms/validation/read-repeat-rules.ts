// The rules of a repeat section (the rows between a repeat start and end marker): row limits (1 to 50, the maximum never
// below the minimum), the labels, the total line and the compact summary keys.
import { readInt } from "@/lib/forms/read-json/read-int";
import { readStringList } from "@/lib/forms/read-json/read-string-list";
import { readText } from "@/lib/forms/read-json/read-text";
import type { RepeatRules } from "@/lib/forms/validation/field-validation";

export function readRepeatRules(v: Record<string, unknown>): RepeatRules {
  const minItems = readInt(v.repeatMinItems, { min: 1, max: 50, over: "clamp" }) ?? 1;
  const maxItems = readInt(v.repeatMaxItems, { min: 1, max: 50, over: "clamp" });
  const suffix = typeof v.repeatTotalSuffix === "string" ? v.repeatTotalSuffix.slice(0, 10) : "";
  const target = typeof v.repeatTotalTarget === "number" && Number.isFinite(v.repeatTotalTarget) && v.repeatTotalTarget > 0
    ? v.repeatTotalTarget
    : null;
  return {
    repeatMinItems: minItems,
    repeatMaxItems: maxItems === null ? null : Math.max(minItems, maxItems),
    repeatAddLabel: readText(v.repeatAddLabel, 80, "cut") ?? "Add row",
    repeatItemLabel: readText(v.repeatItemLabel, 80, "cut"),
    repeatTotalFieldKey: readText(v.repeatTotalFieldKey, 120, "drop"),
    repeatTotalLabel: readText(v.repeatTotalLabel, 80, "cut") ?? "Total",
    repeatTotalSuffix: suffix,
    repeatTotalTarget: target,
    repeatCompactCards: v.repeatCompactCards === true,
    repeatSummaryFieldKeys: readStringList(v.repeatSummaryFieldKeys, { maxItems: 8, maxLength: 120 }),
  };
}
