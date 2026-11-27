// The database name given by an @map("x") or @@map("x") in the text, or the fallback when there is none.
export function mappedName(text: string, fallback: string): string {
  const match = /@@?map\("([^"]+)"\)/.exec(text);
  return match ? match[1] : fallback;
}
