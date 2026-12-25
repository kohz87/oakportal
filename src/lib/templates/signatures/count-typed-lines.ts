// Where the text of one line ends: a paragraph, a table cell, a line break.
const BREAKS = /<\/?(?:p|div|li|td|th|tr|h[1-6]|section)\b[^>]*>|<br\b[^>]*>/gi;

// How many lines of a printed document have a line typed to sign on ("____"). Two in one line, such as a name and a date, are one.
export function countTypedLines(html: string): number {
  return html.replace(/<style[\s\S]*?<\/style>/gi, "").split(BREAKS).filter((line) => /_{4,}/.test(line.replace(/<[^>]*>/g, ""))).length;
}
