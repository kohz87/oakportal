import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";

// The ID-number fields a Word file really prints and whose records they belong to: a field counts when the file has its control and a
// section the file uses (or a single picker) lists someone for it.
export function idKeysInFill(
  fill: { items: Readonly<Record<string, readonly OakDocItem[]>>; idKeys?: Readonly<Record<string, string>> },
  tags: readonly string[],
): { fields: string[]; keys: string[] } {
  const wanted = new Set(tags.filter((tag) => tag.endsWith(".identificationNumber")));
  const fields = new Set<string>();
  const keys = new Set<string>();
  const add = (field: string, key: string) => {
    fields.add(field);
    keys.add(key);
  };
  for (const [section, items] of Object.entries(fill.items)) {
    if (!tags.includes(section)) continue;
    for (const item of items) {
      for (const field of Object.keys(item.values)) if (item.idKey && wanted.has(field)) add(field, item.idKey);
    }
  }
  for (const [field, key] of Object.entries(fill.idKeys ?? {})) if (tags.includes(field)) add(field, key);
  return { fields: [...fields].sort(), keys: [...keys].sort() };
}
