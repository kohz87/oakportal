import { ID_ROW_KEYS, ID_WORDS } from "./id-words";
import { isObjectRecord } from "./repeat/is-object-record";

// The answer with every value in a list row (a shareholder, an officer) left out when the row's own name for it says it is an ID number
// ("idNumber", "passport_no", "NRIC"). Rows keep the answers as typed, and not every ID has a shape that masking knows. Lists and lists of
// lists are walked; anything else is returned as it is. Pure: the stored answer is not changed.
export function withoutIdRowValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((entry) => withoutIdRowValues(entry));
  if (!isObjectRecord(value)) return value;
  // "idNumber" and "passport_no" read as words, so the word test sees them.
  // A key written as one word ("PASSPORTNO") has no words to split, so it is matched whole.
  const kept = Object.entries(value).filter(
    ([key]) =>
      !ID_WORDS.test(key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_.\-]+/g, " ")) && !ID_ROW_KEYS.includes(key.toLowerCase().replace(/[^a-z0-9]/g, "")),
  );
  return Object.fromEntries(kept.map(([key, entry]) => [key, withoutIdRowValues(entry)]));
}
