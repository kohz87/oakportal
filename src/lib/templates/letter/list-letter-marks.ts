import { isRecord } from "@/lib/db/is-record";

// The attributes of every text style (font, size, colour) anywhere in stored JSON: a document, or a live one with its values and the sections set aside.
export function listLetterMarks(json: unknown): Record<string, unknown>[] {
  if (Array.isArray(json)) return json.flatMap(listLetterMarks);
  if (!isRecord(json)) return [];
  if (json.type === "textStyle") return isRecord(json.attrs) ? [json.attrs] : [];
  return Object.values(json).flatMap(listLetterMarks);
}
