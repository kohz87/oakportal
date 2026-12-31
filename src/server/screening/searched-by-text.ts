import type { ScreeningSubject } from "./subject-types";

// What a search uses, in words: "Searched by name, country (Singapore), date of birth and gender." It never gives the date itself.
export function searchedByText({ country, dateOfBirth, gender }: Pick<ScreeningSubject, "country" | "dateOfBirth" | "gender">): string {
  const parts = ["name", ...(country ? ["country (" + country + ")"] : []), ...(dateOfBirth ? ["date of birth"] : []), ...(gender ? ["gender"] : [])];
  return "Searched by " + (parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " : "") + parts.at(-1) + ".";
}
