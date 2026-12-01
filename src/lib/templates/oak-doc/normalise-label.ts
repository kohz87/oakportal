// A label compared as people read it: same letters whatever the spacing, width forms or case.
export function normaliseLabel(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}
