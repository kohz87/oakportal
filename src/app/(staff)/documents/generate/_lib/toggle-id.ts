// Adds the id when it is missing, removes it when it is present. Order of the others is kept.
export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id];
}

