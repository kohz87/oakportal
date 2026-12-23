import { personBaseKey } from "@/lib/templates/company-answers/person-base-key";
import { PERSON_DETAIL_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import { readItemAnswers } from "./read-item-answers";

// The details beside the name of every person picked for a question of a batch item, by the key of their field ("nominee.address"). Any of them may have been read from the contacts.
export function pickedDetailKeys(configuration: unknown): ReadonlySet<string> {
  return new Set(
    Object.entries(readItemAnswers(configuration)).flatMap(([question, answer]) => ("person" in answer ? PERSON_DETAIL_NAMES.map((name) => personBaseKey(question) + "." + name).filter((key) => key !== question) : [])),
  );
}
