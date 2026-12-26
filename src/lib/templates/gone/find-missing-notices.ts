import { DomUtils, parseDocument } from "htmlparser2";

// Documents made before 26 Dec 2026 say "partial".
const NOTICE = /\[missing (?:section|partial): ([a-z][a-z0-9_-]*)\]/g;

// The sections a document's printed HTML says are missing, each once: its reference name (key) and the notice as it stands there (text). Read from the words, because the editor may put marks in them; a notice somebody took out or wrote over
// no longer counts. New documents never have one (find-missing-sections.ts); some made before that do.
export function findMissingNotices(html: string): { key: string; text: string }[] {
  if (!html.includes("missing")) return [];
  const found = [...DomUtils.textContent(parseDocument(html)).matchAll(NOTICE)].map(([text, key]) => ({ key: key!, text }));
  return found.filter(({ key }, at) => found.findIndex((one) => one.key === key) === at);
}
