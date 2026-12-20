import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { OptionDraft } from "./option-draft";

// One stored option as an editor row. Its nested choices are rows too (one level).
export function toOptionDraft(option: FieldChoice, index: number): OptionDraft {
  return {
    rowId: "stored-" + index,
    origin: index,
    originValue: option.value,
    label: option.label,
    defaultSelected: option.defaultSelected,
    requiredSelected: option.requiredSelected,
    allowTextInput: option.allowTextInput,
    textInputLabel: option.textInputLabel,
    tooltipText: option.tooltipText,
    bodyHtml: option.bodyHtml,
    hasRule: option.condition !== null,
    childSelectionMode: option.childSelectionMode === "single" ? "single" : "multiple",
    openedChildren: option.childOptions.map((child) => child.value),
    children: option.childOptions.map((child, childIndex) => ({
      ...toOptionDraft(child, childIndex),
      rowId: "stored-" + index + "-" + childIndex,
    })),
  };
}
