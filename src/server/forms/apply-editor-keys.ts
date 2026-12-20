import { setOrDelete } from "./set-or-delete";
import type { OptionChildRow } from "./option-row-types";

// Writes the flags the editor owns onto a stored option, using Oakcloud's key names. A flag that is off is removed, not set to false.
// Every other key of the stored option (value, condition, placeholder, unknown keys) is kept as it was.
export function applyEditorKeys(base: Record<string, unknown>, row: OptionChildRow): Record<string, unknown> {
  const next: Record<string, unknown> = { ...base, label: row.label };
  setOrDelete(next, "defaultSelected", row.defaultSelected ? true : undefined);
  setOrDelete(next, "requiredSelected", row.requiredSelected ? true : undefined);
  setOrDelete(next, "allowTextInput", row.allowTextInput ? true : undefined);
  setOrDelete(next, "textInputLabel", row.allowTextInput && row.textInputLabel ? row.textInputLabel : undefined);
  setOrDelete(next, "tooltipText", row.tooltipText && row.tooltipText.trim() !== "" ? row.tooltipText : undefined);
  setOrDelete(next, "bodyHtml", row.bodyHtml && row.bodyHtml.trim() !== "" ? row.bodyHtml : undefined);
  setOrDelete(next, "childSelectionMode", row.childSelectionMode === "single" ? "single" : undefined);
  return next;
}
