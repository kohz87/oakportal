// Escapes the characters a SQL LIKE / ILIKE pattern treats as wildcards (% and _) and the escape character itself (backslash), so
// Prisma's `contains` matches the typed text literally: a typed "%" finds a percent sign, not everything.
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (ch) => "\\" + ch);
}
