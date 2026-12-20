import type { FieldChoice } from "@/lib/forms/options/field-choice";
import type { ChoiceAnswerEntry } from "./choice-answer-types";

// Checks one pick against its option: the Other text (not asked of a half-finished save), and the nested picks one level down. Returns the first message or null.
// Conditions are read on top-level options only, so nested options are not re-checked here.
export function checkChoiceEntry(option: FieldChoice, entry: ChoiceAnswerEntry, partial = false): string | null {
  if (!partial && option.allowTextInput && entry.detailText.trim() === "") return 'Fill in the box for "' + option.label + '".';
  if (entry.children.length === 0 && option.childOptions.length === 0) return null;
  if (option.childOptions.length === 0 && entry.children.length > 0) return "Choose from the list.";
  for (const child of entry.children) {
    const childOption = option.childOptions.find((candidate) => candidate.value.trim() === child.value.trim());
    if (!childOption) return "Choose from the list.";
    if (!partial && childOption.allowTextInput && child.detailText.trim() === "") return 'Fill in the box for "' + childOption.label + '".';
  }
  if (option.childSelectionMode === "single" && entry.children.length > 1) {
    return '"' + option.label + '" allows one choice only.';
  }
  // "Pick one" keeps only the first always-ticked choice (the page and the post do the same), so only that one must stay ticked.
  const lockedOptions = option.childOptions.filter((childOption) => childOption.requiredSelected);
  for (const childOption of option.childSelectionMode === "single" ? lockedOptions.slice(0, 1) : lockedOptions) {
    if (!entry.children.some((child) => child.value.trim() === childOption.value.trim())) {
      return '"' + childOption.label + '" must stay ticked.';
    }
  }
  return null;
}
