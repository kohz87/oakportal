import { plainTextOf } from "./plain-text-of";
import type { SentrowebSearch } from "./types";

// Whether an answer says it is for exactly this search: the same name, type, country, date of birth and spelling option. Else it describes another search.
export function doesAnswerFit(answer: Record<string, unknown>, search: SentrowebSearch): boolean {
  const plain = (name: string) => name.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
  // Not there, null and "" all mean that the field was blank; anything else than text is odd.
  const isEcho = (value: unknown, sent: string | null) => (value === undefined || value === null ? "" : typeof value === "string" ? value.trim() : null) === (sent ?? "");
  const isEntity = search.searchType === "ENTITY";
  const name = plainTextOf(answer.name);
  return (
    answer.searchEntity === isEntity &&
    answer.searchIndividual === !isEntity &&
    name !== null &&
    plain(name) === plain(search.name) &&
    isEcho(answer.country, search.country) &&
    isEcho(answer.dateOfBirth, search.dateOfBirth) &&
    answer.fuzzyValue === search.fuzzy
  );
}
