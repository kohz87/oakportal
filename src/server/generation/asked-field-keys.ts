import { isPickSuppliedKey } from "@/lib/templates/party/is-pick-supplied-key";
import { readPlaceholderKeys } from "./read-placeholder-keys";

// The keys a template asks a person for: its stored placeholder keys and, for a Word template, its custom control tags. A Word
// template's per-person questions ("item.<key>") are asked person by person, and the values a picked person supplies are not asked.
export function askedFieldKeys(placeholders: unknown, word: { customTags: readonly string[] } | null): string[] {
  const keys = [...new Set([...readPlaceholderKeys(placeholders), ...(word?.customTags ?? [])])];
  return word ? keys.filter((key) => !key.startsWith("item.") && !isPickSuppliedKey(key)) : keys;
}
