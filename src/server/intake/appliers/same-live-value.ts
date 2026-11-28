import type { AddressValue } from "../extraction/bizfile-field-drafts";
import { addressSame } from "../extraction/address-same";


// True when a value stored with an intake field and the value on the record now are the same thing. Empty and missing are
// the same; an address is compared part by part the way the BizFile reading does.
export function sameLiveValue(stored: unknown, live: unknown): boolean {
  const a = stored === undefined || stored === "" ? null : typeof stored === "string" ? stored.trim() : stored;
  const b = live === undefined || live === "" ? null : typeof live === "string" ? live.trim() : live;
  if (a === null || b === null) return a === b;
  if (typeof a === "object" && typeof b === "object" && "streetName" in a && "streetName" in b) {
    return addressSame(a as AddressValue, b as AddressValue);
  }
  return JSON.stringify(a) === JSON.stringify(b);
}
