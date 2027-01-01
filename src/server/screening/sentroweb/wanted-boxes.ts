import { BOXES } from "./selectors";
import type { SentrowebSearch } from "./types";

export interface WantedBox {
  label: string;
  isOn: boolean;
  /** The form draws Male and Female only for an individual, so they may be missing when they are not wanted. */
  mayBeMissing: boolean;
}

// How every box of the form has to stand for a search, the ones that must be off as well: a gender left over from an earlier search would be a different search.
export function wantedBoxes({ searchType, fuzzy, gender }: Pick<SentrowebSearch, "searchType" | "fuzzy" | "gender">): WantedBox[] {
  const isEntity = searchType === "ENTITY";
  const [type, other] = isEntity ? [BOXES.entity, BOXES.individual] : [BOXES.individual, BOXES.entity];
  return [
    { label: type, isOn: true, mayBeMissing: false },
    { label: other, isOn: false, mayBeMissing: false },
    { label: BOXES.fuzzy, isOn: fuzzy, mayBeMissing: false },
    { label: BOXES.male, isOn: gender === "MALE", mayBeMissing: gender !== "MALE" },
    { label: BOXES.female, isOn: gender === "FEMALE", mayBeMissing: gender !== "FEMALE" },
  ];
}
