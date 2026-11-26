import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";

// Placeholder keys still left as {{key}} text in a document's HTML. Generation shows a missing value as the token
// in a marker, and the editor's sanitiser drops the marker's class but keeps the text, so the text is what is scanned.
export function findUnfilledPlaceholders(html: string): string[] {
  const text = html.replace(/<[^>]*>/g, "");
  const keys = new Set<string>();
  for (const match of text.matchAll(FIELD_TOKEN)) keys.add(match[1] ?? "");
  keys.delete("");
  return [...keys];
}
