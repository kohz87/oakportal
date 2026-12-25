import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { Party } from "@/lib/templates/party/party-types";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";

export type LivePeopleRow = { key: string; name: string; note: string; on: boolean };
export type LivePeopleList = { list: string; repeat: string; title: string; subtitle: string; rows: LivePeopleRow[]; contacts: boolean };

const TITLES = { directors: "Directors", shareholders: "Shareholders", officers: "Officers", contacts: "", resolutions: "Resolutions" } as const;

// The lists of people the repeated sections of a document print, each with whoever is in it and whoever could be. offered holds whom the
// company lists today. The rows keep their order while people are switched on and off: the company's own first, then the others by name. A person with two
// shareholdings is one row. The signers and representatives of an agreement are changed on the agreement, so their lists are not here.
export function livePeopleLists(state: LiveState, offered: Readonly<Record<string, readonly Party[]>>): LivePeopleList[] {
  return Object.keys(state.people).flatMap((list) => {
    const repeat = listRepeat(list);
    const patterns = repeatedSections(state, list);
    if (!repeat || isAgreementRepeat(repeat) || patterns.length === 0 || !patterns.some(({ attrs }) => state.sections[attrs.id]!.on)) return [];
    const signs = patterns.some((pattern) => holdsNodeType(pattern, OAK_SIGNATURE));
    const parties = offered[list];
    const here = state.people[list]!;
    const known: LivePerson[] = [...here, ...(state.removedPeople[list] ?? [])];
    const nameOf = (one: LivePerson) => one.fields.name?.value || one.fields.heading?.value || (repeat === "resolutions" ? "Resolution without a heading" : "Without a name");
    const keys = [...new Set([...(parties ?? []).map((party) => party.key), ...known.map((one) => personRecordKey(one.key)).sort()])];
    const rows = keys.map((key): LivePeopleRow => {
      const party = parties?.find((one) => one.key === key);
      const person = known.find((one) => personRecordKey(one.key) === key);
      const left = parties && !party && person && Object.values(person.fields).some((field) => field.source === "company");
      return { key, name: person ? nameOf(person) : party!.name, note: person?.other ? "Typed here in place of a listed person" : party ? party.roles.join(", ") : left ? "Not on the company record any more" : "", on: here.some((one) => personRecordKey(one.key) === key) };
    });
    const title = (TITLES[repeat] || sectionLabel(patterns[0]!.attrs.title)) + (signs ? " who sign" : "");
    const who = repeat === "resolutions" ? "The resolutions typed for this document." : repeat === "contacts" ? "The people this document names here." : "The current " + repeat + " on the company record.";
    return [{ list, repeat, title, subtitle: who + (signs ? " Each one gets a signature block." : " It prints once for " + REPEAT_LABELS[repeat] + "."), rows, contacts: repeat === "contacts" }];
  });
}
