import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { listFieldAttrs } from "@/lib/live-doc/list-field-attrs";
import { entryField } from "@/lib/live-doc/people/entry-field";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { PERSON_DETAIL_NAMES } from "@/lib/templates/company-answers/person-detail-names";

// The details of each person that the text of a list prints beside the name ("role", "idNumber"), in the order the page asks for them.
export function printedPersonDetails(state: LiveState, list: string): string[] {
  const printed = new Set(repeatedSections(state, list).flatMap(({ attrs, content }) => listFieldAttrs(content ?? []).flatMap(({ key }) => (attrs.repeat ? (entryField(key, attrs.repeat, { list: "", key: "" })?.key ?? []) : []))));
  // What a template asks about each person stands under their switch by itself (SetupPersonAsks), but not for an agreement's own people.
  const asked = isAgreementRepeat(listRepeat(list)) ? [...printed].filter((name) => name.startsWith("item.")) : [];
  return [...PERSON_DETAIL_NAMES.filter((name) => name !== "name" && name !== "idLabel" && (printed.has(name) || (name === "phone" && printed.has("phoneAfterEmail")))), ...asked];
}
