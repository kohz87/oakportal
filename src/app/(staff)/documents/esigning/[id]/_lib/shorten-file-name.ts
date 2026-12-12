// A long file name shortened to `limit` characters, keeping its start and its end (the end holds the year or the version).
export function shortenFileName(name: string, limit = 40): string {
  if (name.length <= limit) return name;
  const tail = 18;
  return name.slice(0, limit - 1 - tail) + "…" + name.slice(-tail);
}
