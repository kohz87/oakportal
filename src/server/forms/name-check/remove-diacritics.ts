// The name with accents removed (é becomes e).
export function removeDiacritics(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
}
