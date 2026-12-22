import type { LiveFieldReading } from "./read-live-field";

// The full ID numbers by whose they are. Null: the record is gone, so the number prints as a blank. Not in the map: it prints masked.
export type IdNumbers = ReadonlyMap<string, string | null>;

// What a field prints: its value, with the full ID number in place of the masked one where that is known. "" is a blank.
export function printedLiveValue(field: LiveFieldReading | null, idNumbers: IdNumbers): string {
  const full = field?.idKey ? idNumbers.get(field.idKey) : undefined;
  return full === undefined ? (field?.value ?? "") : (full ?? "");
}
