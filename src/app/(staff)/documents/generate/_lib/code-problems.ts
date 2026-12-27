import { listCodeAnswers } from "@/lib/live-doc/list-code-answers";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { listTag } from "./list-tag";
import type { OpenedCompany } from "./setup-types";

// The values of one document that hold a code which prints as it stands, by the key of their place (SetupProblem): whatever box they were typed in, also one that is no answer of the batch, such as the UEN or a detail of
// somebody added by hand. About a person it says whose detail it is, as the place it leads to is their list.
export function codeProblems(state: LiveState, lists: OpenedCompany["lists"]): Record<string, string> {
  return Object.fromEntries(listCodeAnswers(state).map(({ key, person, label, problem }) => (person ? [[listTag(lists, person.list) ?? person.list, personRecordKey(person.key), key.replace(/^item\./, "")].join("\n"), label + ": " + problem] : [key, problem])));
}
