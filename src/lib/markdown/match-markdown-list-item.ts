export interface MarkdownListItemLine {
  indent: number;
  ordered: boolean;
  /** The number the marker carries (1 for a bullet). */
  number: number;
  text: string;
}

const ITEM = /^( *)([-*+]|\d{1,9}[.)])[ \t]+(.*)$/;

// A list line: "- x", "* x", "+ x", "1. x" or "1) x", with its indent in spaces. Four spaces or more of indent are still an
// item (nesting is by indent), the marker must be followed by a space so "*bold*" and "-5" are not items.
export function matchMarkdownListItem(line: string): MarkdownListItemLine | null {
  const m = ITEM.exec(line.replace(/^\t+/, (tabs) => "  ".repeat(tabs.length)));
  if (!m) return null;
  const ordered = /\d/.test(m[2]);
  return { indent: m[1].length, ordered, number: ordered ? parseInt(m[2], 10) : 1, text: m[3] };
}
