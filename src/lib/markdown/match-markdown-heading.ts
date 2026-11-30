export interface MarkdownHeadingLine {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

// "# Title" to "###### Title" (up to three spaces of indent, a space after the hashes). A closing run of "#" is dropped.
export function matchMarkdownHeading(line: string): MarkdownHeadingLine | null {
  const m = /^ {0,3}(#{1,6})[ \t]+(.*)$/.exec(line);
  if (!m) return null;
  let text = m[2].trimEnd();
  let end = text.length;
  while (end > 0 && text[end - 1] === "#") end--;
  // Only a closing run set apart by a space counts ("C#" keeps its hash).
  if (end < text.length && (end === 0 || text[end - 1] === " ")) text = text.slice(0, end).trimEnd();
  return { level: m[1].length as MarkdownHeadingLine["level"], text };
}
