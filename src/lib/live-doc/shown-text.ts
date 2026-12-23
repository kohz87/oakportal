import type { LiveDocument } from "./live-document";

// What a document shows, as one text to compare or to take a fingerprint of: its words, values, sections and people. When and by whom a value was set prints nowhere, so
// it is left out, and the order of an object's keys does not count, because the database sorts them.
export function shownText({ doc, state }: LiveDocument): string {
  const plain = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(plain);
    if (typeof value !== "object" || value === null) return value;
    const entries = Object.entries(value).filter(([key, one]) => !((key === "at" || key === "byId") && (typeof one === "string" || one === null)));
    return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, one]) => [key, plain(one)]));
  };
  return JSON.stringify(plain({ doc, state }));
}
