import type { PlaceholderRef } from "./variant-snapshot-types";

// The placeholder list stored on a partial: objects with a key; anything else is ignored.
export function readPlaceholders(value: unknown): PlaceholderRef[] {
  if (!Array.isArray(value)) return [];
  const out: PlaceholderRef[] = [];
  for (const entry of value) {
    if (entry && typeof entry === "object" && typeof (entry as { key?: unknown }).key === "string") {
      const item = entry as { key: string; label?: unknown; required?: unknown };
      out.push({
        key: item.key.replace(/^service\.fields\./, ""),
        label: typeof item.label === "string" ? item.label : undefined,
        required: item.required === true,
      });
    }
  }
  return out;
}
