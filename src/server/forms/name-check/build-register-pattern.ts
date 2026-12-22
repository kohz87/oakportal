import { getRegisterKey } from "./get-register-key";
import { listChunkReadings } from "./list-chunk-readings";
import { REGISTER_ENDING_WORDS } from "./register-pattern-words";
import { splitKeyIntoChunks } from "./split-key-into-chunks";

const ENDINGS = "(?:" + REGISTER_ENDING_WORDS.join("|") + ")*";

// The regular expression a registered name must satisfy to be a possible match for the typed name, or null when the typed name has
// nothing left to compare (only ignored words; the caller must then not call it free). It runs on the register name as one run of
// capitals and digits (no spaces, no punctuation, SINGAPORE removed). The shape: an optional THE, the typed name's joined key, then
// only ignored endings. Each known word in the key also accepts its plural and its similarity family, and every way the joined key can
// be cut into words is accepted (PARTNERS + SHIPPING as well as PARTNERSHIP + PING). It may let through names the matcher then refuses;
// it must never refuse a name the matcher accepts.
export function buildRegisterPattern(name: string): string | null {
  const key = getRegisterKey(name);
  if (key.length === 0) return null;
  const body = splitKeyIntoChunks(key)
    .map((chunk) => {
      const readings = listChunkReadings(chunk);
      if (!readings) return "[A-Z0-9]+";
      return readings.length === 1 ? (readings[0] ?? "") : "(?:" + readings.join("|") + ")";
    })
    .join("");
  return "^(?:THE)?" + body + ENDINGS + "$";
}
