// Page text as it is stored: NUL bytes (which Postgres text cannot hold) and runs of white space are removed.
export function cleanPageText(raw: string): string | null {
  const text = raw.replace(/\x00/g, "").replace(/\s+/g, " ").trim();
  return text.length > 0 ? text : null;
}
