import { PERSON_ID_NAMES } from "@/lib/templates/company-answers/person-detail-names";

// True for the name of a person's detail that is their ID number. An answer about a person ("item.idNumber") is not: somebody typed that.
export function isIdName(name: string): boolean {
  return (PERSON_ID_NAMES as readonly string[]).includes(name);
}
