import type { Party } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { personFieldsAsked } from "./person-fields-asked";

// True when a picked person needs a row of their own under the list: they are asked something, or the one list shown does not hold their
// tick (found among the contacts, picked from the other list, or not on the record any more). Otherwise the row would only repeat the tick.
export function needsPersonRow(party: Party, section: Pick<PersonQuestionSection, "fields" | "rule">, company: { officers: Party[]; shareholders: Party[] }): boolean {
  const [only, ...more] = section.rule.sources;
  if (personFieldsAsked(section.fields, party).length > 0 || more.length > 0 || (only !== "officers" && only !== "shareholders")) return true;
  // The officers' list holds no companies.
  if (only === "officers" && party.corporate) return true;
  return !company[only].some((one) => one.key === party.key);
}
