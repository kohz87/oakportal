// A thematic break: three or more of the same "-", "*" or "_" (spaces between allowed) and nothing else on the line. Read by
// hand rather than by a repeated-group regex, which can backtrack on a long line of spaces.
export function isMarkdownRule(line: string): boolean {
  let mark = "";
  let count = 0;
  for (const ch of line) {
    if (ch === " " || ch === "\t") continue;
    if (ch !== "-" && ch !== "*" && ch !== "_") return false;
    if (mark && ch !== mark) return false;
    mark = ch;
    count++;
  }
  return count >= 3 && line.length - line.trimStart().length < 4;
}
