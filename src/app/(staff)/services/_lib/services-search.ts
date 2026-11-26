import { first } from "./first-search-text";

export type ServicesSearch = { q?: string; service?: string };

type RawSearch = Record<string, string | string[] | undefined>;

// Reads the services address. The search box matches company names; the service param opens a drawer.
export function parseServicesSearch(raw: RawSearch): ServicesSearch {
  return { q: first(raw.q, 100), service: first(raw.service, 64) };
}
