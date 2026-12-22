import { hashIdNumber } from "@/lib/crypto/id-number/hash-id-number";
import { readFieldMapping } from "./read-field-mapping";

// Kept in a response's metadata (never in its answers, which feed lists, exports and PDFs): the question mapped to the contact's ID
// number and the keyed hash of its answer, the same hash contacts store. Automations match a contact by it without decrypting.
export interface IdNumberMatch {
  fieldKey: string;
  hash: string;
}

// The match for a response's clear answers, or null when no answered question is mapped to the contact's ID number.
export function findIdNumberMatch(fields: readonly { key: string; options: unknown }[], values: Record<string, unknown>): IdNumberMatch | null {
  for (const field of fields) {
    if (readFieldMapping(field) !== "contact.idNumber") continue;
    const value = values[field.key];
    if (typeof value === "string" && value.trim() !== "") return { fieldKey: field.key, hash: hashIdNumber(value.normalize("NFKC")) };
  }
  return null;
}
