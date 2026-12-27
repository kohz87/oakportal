import { askedCodeAnswers } from "@/lib/live-doc/asked-code-answers";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { listTag } from "./list-tag";
import type { OpenedCompany } from "./setup-types";

// The values one document asks for now that hold a code which prints as it stands, by the key of their place (SetupProblem): whatever box they were typed in, also one that is no answer of the batch, such as the UEN or a detail of
// somebody added by hand. About a person it says whose detail it is, as the place it leads to is their list.
export function codeProblems(live: LiveDocument, lists: OpenedCompany["lists"]): Record<string, string> {
  return Object.fromEntries(askedCodeAnswers(live).map(({ key, person, label, problem }) => (person ? [[listTag(lists, person.list) ?? person.list, personRecordKey(person.key), key.replace(/^item\./, "")].join("\n"), label + ": " + problem] : [key, problem])));
}
