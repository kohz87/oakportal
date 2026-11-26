import { FIELD_TOKEN, PARTIAL_TOKEN } from "./placeholder-token";

export type PlaceholderRef = { type: "field" | "partial"; key: string };

// Tokens in one piece of text, without repeats. Partial references come first.
export function extractPlaceholders(text: string): PlaceholderRef[] {
  const seen = new Map<string, PlaceholderRef>();
  for (const match of text.matchAll(PARTIAL_TOKEN)) {
    seen.set("partial:" + match[1], { type: "partial", key: match[1] ?? "" });
  }
  for (const match of text.matchAll(FIELD_TOKEN)) {
    seen.set("field:" + match[1], { type: "field", key: match[1] ?? "" });
  }
  return [...seen.values()];
}
