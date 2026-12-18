import type { SsicOption } from "./use-ssic-search";

// Looks a typed 5-digit code up in the list, for a person who typed it and moved on before the search had caught up. A failed
// search gives null: the typed code is kept as it is.
export async function findExactSsic(code: string, search: (query: string) => Promise<SsicOption[]>): Promise<SsicOption | null> {
  try {
    return (await search(code)).find((option) => option.code === code) ?? null;
  } catch {
    return null;
  }
}
