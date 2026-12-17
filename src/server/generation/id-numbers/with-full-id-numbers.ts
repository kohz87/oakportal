import type { OakDocFill } from "@/lib/templates/oak-doc/oak-doc-types";

// A copy of the fill to print from, with each known full ID number in place of the masked one. The fill given is not changed: it is
// what gets stored with the document.
export function withFullIdNumbers(fill: OakDocFill, numbers: ReadonlyMap<string, string>): OakDocFill {
  const items = Object.fromEntries(
    Object.entries(fill.items).map(([section, list]) => [
      section,
      list.map((item) => {
        const full = item.idKey ? numbers.get(item.idKey) : undefined;
        if (!full) return item;
        const values = Object.fromEntries(Object.entries(item.values).map(([field, value]) => [field, field.endsWith(".identificationNumber") ? full : value]));
        return { ...item, values };
      }),
    ]),
  );
  const values = { ...fill.values };
  for (const [field, key] of Object.entries(fill.idKeys ?? {})) {
    const full = numbers.get(key);
    if (full) values[field] = full;
  }
  return { ...fill, items, values };
}
