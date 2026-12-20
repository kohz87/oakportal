import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { applyEditorKeys } from "./apply-editor-keys";
import { mergeChildRows } from "./merge-child-rows";
import type { OptionChildRow } from "./option-row-types";
import { uniqueOptionValue } from "./unique-option-value";

// One row back to its stored shape. A row with a stored option keeps its value and everything the editor does not own; a plain
// option stays a plain string while nothing about it needs an object. A new row gets a fresh value. Nested choices are written
// for every shape of option (a plain text, an imported object and a new row), and removed when the row has none left.
export function mergeOptionRow(row: OptionChildRow & { children?: readonly OptionChildRow[]; openedChildren?: readonly string[] }, stored: FieldChoice | undefined, taken: Set<string>): unknown {
  const children = row.children ?? [];
  const hasChildren = children.length > 0;
  const hasFlags = row.defaultSelected || row.requiredSelected || row.allowTextInput || (row.tooltipText ?? "").trim() !== ""
    || (row.bodyHtml ?? "").trim() !== "" || row.childSelectionMode === "single" || hasChildren;
  const withChildren = (next: Record<string, unknown>): Record<string, unknown> => {
    if (hasChildren) next.childOptions = mergeChildRows(children, stored?.childOptions ?? [], row.openedChildren);
    else delete next.childOptions;
    return next;
  };
  if (!stored) {
    const value = uniqueOptionValue(row.label, taken);
    if (!hasFlags) return value;
    return withChildren(applyEditorKeys({ value }, row));
  }
  const base = stored.stored;
  if (typeof base === "string") {
    if (row.label === stored.label && !hasFlags) return base;
    return withChildren(applyEditorKeys({ value: base }, row));
  }
  const record = base && typeof base === "object" && !Array.isArray(base) ? (base as Record<string, unknown>) : { value: stored.value };
  return withChildren(applyEditorKeys(record, row));
}
