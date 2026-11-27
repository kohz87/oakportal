// Index of the first character at or after from that is not JSON whitespace.
export function skipSpace(line: string, from: number): number {
  let at = from;
  while (at < line.length && (line[at] === " " || line[at] === "\t" || line[at] === "\r" || line[at] === "\n")) at += 1;
  return at;
}
