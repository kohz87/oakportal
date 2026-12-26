import { DomUtils, parseDocument } from "htmlparser2";

// Documents made before 26 Dec 2026 say "partial".
const NOTICE = /\[missing (?:section|partial): ([a-z][a-z0-9_-]*)\]/g;

// The sections a document's printed HTML says are missing, by reference name, each once. Read from the words, because the editor may put marks in them; a notice somebody took out or wrote over
// no longer counts. New documents never have one (find-missing-sections.ts); some made before that do.
export function findMissingNotices(html: string): string[] {
  if (!html.includes("missing")) return [];
  return [...new Set([...DomUtils.textContent(parseDocument(html)).matchAll(NOTICE)].map((match) => match[1]!))];
}
