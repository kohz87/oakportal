import { isRecord } from "@/lib/db/is-record";
import { ownValue } from "@/lib/own-value";

// What a live document calls these fields, by key, as far as it says so itself: a field somebody made has the name they gave it. state: as it is stored, or null for a document without one.
export function liveFieldNames(state: unknown, keys: readonly string[]): Record<string, string> {
  const [once, each] = isRecord(state) ? [state.fields, state.itemFields] : [];
  return Object.fromEntries(
    keys.flatMap((key) => {
      const field = [once, each].flatMap((all) => (isRecord(all) ? [ownValue(all, key)] : [])).find(isRecord);
      return field && typeof field.label === "string" ? [[key, field.label]] : [];
    }),
  );
}
