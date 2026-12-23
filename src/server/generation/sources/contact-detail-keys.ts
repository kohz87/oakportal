import { personBaseKey } from "@/lib/templates/company-answers/person-base-key";

// The details of a picked person that are read from the contacts, by the key of their question. An officer's own record holds the others.
export function contactDetailKeys(questionKey: string): string[] {
  const base = personBaseKey(questionKey);
  return [base + ".email", base + ".phone"];
}
