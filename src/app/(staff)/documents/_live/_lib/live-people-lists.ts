import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { peopleListLabel } from "@/lib/live-doc/people/people-list-label";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { postLabel } from "@/lib/templates/repeats/post-label";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { Party } from "@/lib/templates/party/party-types";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";

// posts: the posts the list is for, in words; none when it takes any.
// added: somebody the list does not offer by itself, put in by hand.
export type LivePeopleRow = { key: string; name: string; note: string; on: boolean; added: boolean };
export type LivePeopleList = { list: string; repeat: string; title: string; subtitle: string; posts: string[]; rows: LivePeopleRow[] };

// The lists of people the repeated sections of a document print, each with whoever is in it and whoever could be. offered holds whom the
// company lists today for each, everyone all of the company's people. The rows keep their order while people are switched on and off: the company's own first, then the others by name. A person with two
// shareholdings is one row. The signers and representatives of an agreement are changed on the agreement, so their lists are not here.
export function livePeopleLists(state: LiveState, offered: Readonly<Record<string, readonly Party[]>>, everyone: readonly Party[] = []): LivePeopleList[] {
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
      const elsewhere = party ? undefined : everyone.find((one) => one.key === key);
      const recorded = person && Object.values(person.fields).some((field) => field.source === "company");
      const note = person?.other ? "Typed here in place of a listed person" : party || elsewhere ? (party ?? elsewhere)!.roles.join(", ") : parties && recorded ? "Not on the company record any more" : person && repeat !== "resolutions" && !recorded ? "From the contacts" : "";
      return { key, name: person ? nameOf(person) : party!.name, note, on: here.some((one) => personRecordKey(one.key) === key), added: !party && !person?.other && repeat !== "resolutions" && (elsewhere !== undefined || !recorded) };
    });
    const title = (repeat === "resolutions" ? "Resolutions" : peopleListLabel(patterns[0]!.attrs)) + (signs ? " who sign" : "");
    const who = repeat === "resolutions" ? "The resolutions typed for this document." : repeat === "contacts" ? "The people this document names here." : "The current " + repeat + " on the company record.";
    return [{ list, repeat, title, subtitle: who + (signs ? " Each one gets a signature block." : " It prints once for " + REPEAT_LABELS[repeat] + "."), posts: [...new Set(patterns.flatMap(({ attrs }) => (repeat === "officers" ? (attrs.posts ?? []) : [])))].map(postLabel), rows }];
  });
}
