import { nameMatchKey } from "@/lib/contacts/name-match-key";
import type { DuplicateReason } from "./collect-duplicate-pairs";

interface NamedContact {
  fullName: string;
  contactType: string;
}

// Two contacts whose names match under nameMatchKey are a possible duplicate when they share an email or phone. Two
// companies whose names only match once endings and brackets are ignored ("Kopi Lane Pte Ltd" and "Kopi Lane (ACRA)")
// are a possible duplicate on the name alone, and so are two companies with the very same name. Two people with the same name and nothing else in common are not.
export function nameMatchReason(first: NamedContact, second: NamedContact, sharesValue: boolean): DuplicateReason | null {
  const key = nameMatchKey(first.fullName);
  if (!key || key !== nameMatchKey(second.fullName)) return null;
  if (sharesValue) return "SAME_NAME_AND_CONTACT";
  const bothCompanies = first.contactType === "CORPORATE" && second.contactType === "CORPORATE";
  return bothCompanies ? "SIMILAR_NAME" : null;
}
