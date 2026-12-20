import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

// Adds or removes a question's key in the response table's summary list, no duplicates. A key added goes at the end and the
// stored order is kept, as Oakcloud does. Other settings stay as they are. Returns null when the list would not change.
export function setSummaryKey(settings: unknown, key: string, on: boolean): Record<string, unknown> | null {
  const record = asJsonRecord(settings);
  const table = asJsonRecord(record.responseTable);
  const list = Array.isArray(table.summaryFieldKeys) ? table.summaryFieldKeys.filter((item): item is string => typeof item === "string") : [];
  const present = list.includes(key);
  if (on === present) return null;
  const summaryFieldKeys = on ? [...list, key] : list.filter((item) => item !== key);
  return { ...record, responseTable: { ...table, summaryFieldKeys } };
}
