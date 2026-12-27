// That notice in a text, with the name in it. Documents made before 26 Dec 2026 say "partial".
export const MISSING_NOTICE = /\[missing (?:section|partial): ([^[\]\n]{1,100})\]/g;

// What prints in the place of a section of the library that can't be printed, by its reference name. find-missing-notices.ts reads it.
export function linkNotice(name: string): string {
  return "[missing section: " + (name.replace(/[[\]]/g, "").trim().slice(0, 100) || "without a name") + "]";
}
