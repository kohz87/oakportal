// Trimmed text, or null when it is blank.
export function blankToNullText(text: string): string | null {
  return text.trim() === "" ? null : text.trim();
}
