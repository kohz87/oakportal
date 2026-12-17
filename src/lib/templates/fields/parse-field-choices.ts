import type { FieldChoice } from "./field-spec";

// Options are plain strings or {value, label} objects. Blank and repeated options are dropped.
export function parseFieldChoices(options: unknown): FieldChoice[] {
  if (!Array.isArray(options)) return [];
  const seen = new Set<string>();
  const choices: FieldChoice[] = [];
  for (const option of options) {
    const record = option && typeof option === "object" ? (option as { value?: unknown; label?: unknown }) : null;
    const value = typeof option === "string" ? option : typeof record?.value === "string" ? record.value : "";
    const label = typeof option === "string" ? option : typeof record?.label === "string" ? record.label : value;
    const text = value.trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    choices.push({ value: text, label: label.trim() || text });
  }
  return choices;
}
