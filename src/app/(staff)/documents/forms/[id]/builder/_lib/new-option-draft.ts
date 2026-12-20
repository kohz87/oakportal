import type { OptionDraft } from "./option-draft";

// A blank row for a new option: a fresh rowId, no stored origin and no flags.
export function newOptionDraft(label = ""): OptionDraft {
  return {
    rowId: "new-" + crypto.randomUUID(),
    origin: null,
    originValue: null,
    label,
    defaultSelected: false,
    requiredSelected: false,
    allowTextInput: false,
    textInputLabel: null,
    tooltipText: null,
    bodyHtml: null,
    hasRule: false,
    childSelectionMode: "multiple",
    children: [],
    openedChildren: [],
  };
}
