import { isRecord } from "@/lib/db/is-record";

// Stored JSON with a change made to the attributes of every text style in it. What is given is not touched.
export function changeLetterMarks<T>(json: T, change: (attrs: Record<string, unknown>) => Record<string, unknown>): T {
  if (Array.isArray(json)) return json.map((one: unknown) => changeLetterMarks(one, change)) as T;
  if (!isRecord(json)) return json;
  if (json.type === "textStyle") return (isRecord(json.attrs) ? { ...json, attrs: change(json.attrs) } : json) as T;
  return Object.fromEntries(Object.entries(json).map(([key, value]) => [key, changeLetterMarks(value, change)])) as T;
}
