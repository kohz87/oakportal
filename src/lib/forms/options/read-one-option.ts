// One stored option read as a FieldChoice, leniently. A text entry is its own value and label. An object gets its
// value as stored, or its label when it has no usable value, and its label from its value when it has none. Flags are
// read as true only when stored true. Text keys are trimmed, and blank reads as null. childOptions are read one level
// down only. Anything that is not a text or an object, or has neither a value nor a label, gives null.
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { readText } from "@/lib/forms/read-json/read-text";

const NO_LIMIT = Number.POSITIVE_INFINITY;

export function readOneOption(entry: unknown, depth: number): FieldChoice | null {
  if (typeof entry === "string") {
    const label = entry.trim();
    if (label === "") return null;
    return {
      value: entry,
      label,
      defaultSelected: false,
      requiredSelected: false,
      bodyHtml: null,
      tooltipText: null,
      allowTextInput: false,
      textInputLabel: null,
      textInputPlaceholder: null,
      childSelectionMode: "multiple",
      childOptions: [],
      condition: null,
      stored: entry,
    };
  }
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return null;
  const item = entry as Record<string, unknown>;
  const label = readText(item.label, NO_LIMIT) ?? "";
  const rawValue = item.value;
  const value =
    typeof rawValue === "string" && rawValue.trim() !== ""
      ? rawValue
      : typeof rawValue === "number" && Number.isFinite(rawValue)
        ? String(rawValue)
        : label;
  if (value.trim() === "") return null;
  const childOptions: FieldChoice[] = [];
  if (depth < 1 && Array.isArray(item.childOptions)) {
    for (const child of item.childOptions) {
      const choice = readOneOption(child, depth + 1);
      if (choice) childOptions.push(choice);
    }
  }
  const condition =
    item.condition !== null && typeof item.condition === "object" && !Array.isArray(item.condition)
      ? (item.condition as Record<string, unknown>)
      : null;
  return {
    value,
    label: label !== "" ? label : value.trim(),
    defaultSelected: item.defaultSelected === true,
    requiredSelected: item.requiredSelected === true,
    bodyHtml: readText(item.bodyHtml, NO_LIMIT),
    tooltipText: readText(item.tooltipText, NO_LIMIT),
    allowTextInput: item.allowTextInput === true,
    textInputLabel: readText(item.textInputLabel, NO_LIMIT),
    textInputPlaceholder: readText(item.textInputPlaceholder, NO_LIMIT),
    childSelectionMode: item.childSelectionMode === "single" ? "single" : "multiple",
    childOptions,
    condition,
    stored: entry,
  };
}
