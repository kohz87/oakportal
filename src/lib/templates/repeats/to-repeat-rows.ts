import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import type { RepeatRow } from "./repeat-row";

// idKey: whose full ID number the person's masked one stands for (see OakDocItem, also for fromContacts). typed: on no record, so every detail is a person's to type.
export type RepeatPerson = RepeatRow & { idKey?: string; fromContacts?: true; typed?: true };

// The people of a list as the rows a repeated section prints, each with its own key: a second shareholding of one person becomes "key#2".
export function toRepeatRows(items: readonly OakDocItem[]): RepeatPerson[] {
  const seen = new Map<string, number>();
  return items.map((item, index) => {
    const base = item.key ?? item.recordKey ?? item.idKey ?? "person:" + (index + 1);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { key: count === 1 ? base : base + "#" + count, values: item.values, ...(item.idKey ? { idKey: item.idKey } : {}), ...(item.fromContacts ? { fromContacts: true as const } : {}) };
  });
}
