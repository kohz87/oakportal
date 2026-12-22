const MAX_TITLE = 200;

// A section name from any text: one line, no more than the 200 characters a name may have, never ending in half an emoji.
export function trimTitle(text: string): string {
  return text.replace(/\uFFFC/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_TITLE).replace(/[\uD800-\uDBFF]$/, "").trimEnd();
}
