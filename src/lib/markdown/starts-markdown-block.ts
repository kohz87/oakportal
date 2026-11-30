import { isMarkdownRule } from "./is-markdown-rule";
import { matchMarkdownHeading } from "./match-markdown-heading";
import { matchMarkdownListItem } from "./match-markdown-list-item";
import { parseMarkdownTable } from "./parse-markdown-table";

// Whether lines[i] opens a block of its own, which ends a paragraph that has no blank line before it (a model often
// writes "Here is the list:" and the first bullet or the table header on the very next line).
export function startsMarkdownBlock(lines: readonly string[], i: number): boolean {
  const line = lines[i];
  return (
    /^ {0,3}(```|~~~|>)/.test(line) ||
    matchMarkdownHeading(line) !== null ||
    isMarkdownRule(line) ||
    matchMarkdownListItem(line) !== null ||
    parseMarkdownTable(lines, i) !== null
  );
}
