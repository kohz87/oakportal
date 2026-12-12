// Reads the choices of a question from its stored options column. Accepts every shape the import and the builder write:
// a bare list of strings or objects, or Oakportal's own object holding a choices list. Anything else reads as no choices.
import type { FieldChoice } from "@/server/forms/field-choice";
import { readStoredList } from "@/server/forms/read-stored-list";

export function readStoredChoices(raw: unknown): FieldChoice[] {
  const list = readStoredList(raw);
  const out: FieldChoice[] = [];
  for (const entry of list) {
    if (typeof entry === "string") {
      if (entry.trim() === "") continue;
      out.push({ value: entry, label: entry.trim(), defaultSelected: false, requiredSelected: false, bodyHtml: null, stored: entry });
      continue;
    }
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const rawValue = item.value;
    const value =
      typeof rawValue === "string" && rawValue.trim() !== ""
        ? rawValue
        : typeof rawValue === "number"
          ? String(rawValue)
          : label;
    if (value.trim() === "") continue;
    out.push({
      value,
      label: label !== "" ? label : value.trim(),
      defaultSelected: item.defaultSelected === true,
      requiredSelected: item.requiredSelected === true,
      bodyHtml: typeof item.bodyHtml === "string" && item.bodyHtml.trim() !== "" ? item.bodyHtml : null,
      stored: entry,
    });
  }
  return out;
}
