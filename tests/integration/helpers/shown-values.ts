import type { LiveDocument } from "@/lib/live-doc/live-document";

// What the page of a document that is not made yet shows for these fields: null for a blank, and for one it does not have.
export function shownValues(live: LiveDocument, keys: readonly string[]): Record<string, string | null> {
  return Object.fromEntries(keys.map((key) => [key, live.state.fields[key]?.value || null]));
}
