import { SENTROWEB_COUNTRIES } from "@/lib/screening/countries/sentroweb-countries";
import type { SentrowebSearch } from "./types";

// What of a search goes into the form: an entity has no country, date of birth or gender, and a country or date that is not exactly in the form's own shape is left blank.
export function sendableSearch(search: SentrowebSearch): SentrowebSearch {
  if (search.searchType === "ENTITY") return { ...search, country: null, dateOfBirth: null, gender: null };
  return {
    ...search,
    country: SENTROWEB_COUNTRIES.some(([name]) => name === search.country) ? search.country : null,
    dateOfBirth: /^\d{4}-\d{2}-\d{2}$/.test(search.dateOfBirth ?? "") ? search.dateOfBirth : null,
  };
}
