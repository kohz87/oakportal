// Puts a name in square brackets into a text box at the cursor, over any selected text. With no cursor (start null) it goes at the
// end. Adds no spaces. The caret goes just after the name, so the next name can follow it.
export function insertNameAt(text: string, name: string, start: number | null, end: number | null): { text: string; caret: number } {
  const token = "[" + name + "]";
  const clamp = (at: number) => Math.min(Math.max(at, 0), text.length);
  const from = start === null ? text.length : clamp(Math.min(start, end ?? start));
  const to = start === null ? text.length : clamp(Math.max(start, end ?? start));
  return { text: text.slice(0, from) + token + text.slice(to), caret: from + token.length };
}
