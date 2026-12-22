// The text, cut to max characters with "…", never through the middle of a character.
export function cutText(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, "") + "…" : text;
}
