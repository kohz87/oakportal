import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { peopleOrder } from "@/lib/live-doc/people/people-order";
import { peopleListLabel } from "@/lib/live-doc/people/people-list-label";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { isFromCompany } from "@/lib/live-doc/people/is-from-company";
import { personSignKey } from "@/lib/live-doc/people/person-sign-key";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { postLabel } from "@/lib/templates/repeats/post-label";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import type { Party } from "@/lib/templates/party/party-types";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";

// A line drawn to sign on, in a text without signature blocks.
const DRAWN_LINE = /_{8,}/;
const NOBODY: ReadonlySet<string> = new Set();
// What a list of an agreement's people is for, and whether they are asked to sign.
const AGREEMENT_SUBTITLES: Partial<Record<string, [signs: string, doesNot: string]>> = {
  signers: ["Each one gets a signature block, and signs in e-signing.", "The people the document names as signing for the client."],
  authorisedRepresentatives: ["The people the document names as representatives. They also sign their specimen signature.", "The people the document names as representatives. This does not change who signs."],
};

// posts: the posts the list is for, in words; none when it takes any.
// added: somebody the list does not offer by itself, put in by hand; everybody in a list of an agreement's people.
// signs: each of them signs in it, in a signature block or on a drawn line.
// joined: whoever came to the list after somebody ordered it, and so stands last.
export type LivePeopleRow = { key: string; name: string; note: string; on: boolean; added: boolean };
export type LivePeopleList = { list: string; repeat: string; title: string; subtitle: string; signs: boolean; posts: string[]; rows: LivePeopleRow[]; joined: string[] };

// The lists of people the repeated sections of a document print, each with whoever is in it and whoever could be. offered holds whom the
// company lists today for each, everyone all of the company's people. The rows stand as the people print (peopleOrder), whoever is switched off in their old place, then whoever else the company offers. A person with two
// shareholdings is one row. The signers and representatives start as the agreement has them, and are this document's own once somebody changes them here.
// asked: who has a place to sign in it (whoSigns).
export function livePeopleLists(state: LiveState, offered: Readonly<Record<string, readonly Party[]>>, everyone: readonly Party[] | null = null, asked: ReadonlySet<string> = NOBODY): LivePeopleList[] {
  // Who signs an agreement's letter always stands above its representatives.
  const lists = Object.keys(state.people).sort((a, b) => Number(listRepeat(b) === "signers") - Number(listRepeat(a) === "signers"));
  return lists.flatMap((list) => {
    const repeat = listRepeat(list);
    const patterns = repeatedSections(state, list);
    if (!repeat || patterns.length === 0 || !patterns.some(({ attrs }) => state.sections[attrs.id]!.on)) return [];
    const signs = patterns.some((pattern) => holdsNodeType(pattern, OAK_SIGNATURE));
    const isAgreement = isAgreementRepeat(repeat);
    const parties = offered[list];
    const here = state.people[list]!;
    const known: LivePerson[] = [...here, ...(state.removedPeople[list] ?? [])];
    const nameOf = (one: LivePerson) => one.fields.name?.value || one.fields.heading?.value || (repeat === "resolutions" ? "Resolution without a heading" : "Without a name");
    // Somebody who is in it by their post or holding is not offered once more by their contact.
    const isBy = (party: Party, key: string) => party.key === key || everyone?.find((one) => one.key === party.key)?.records?.includes(key) === true;
    const free = (parties ?? []).filter((party) => !known.some((one) => isBy(party, personRecordKey(one.key))));
    const keys = [...new Set([...peopleOrder(state, list), ...free.map((party) => party.key)])].filter((key) => free.some((one) => one.key === key) || known.some((one) => personRecordKey(one.key) === key));
    const rows = keys.map((key): LivePeopleRow => {
      const party = parties?.find((one) => isBy(one, key));
      const person = known.find((one) => personRecordKey(one.key) === key);
      // What the paper prints for them; without that, the posts the list is for.
      const role = person?.fields.role?.value.trim();
      const elsewhere = party ? undefined : everyone?.find((one) => one.key === key || one.records?.includes(key));
      const recorded = person && isFromCompany(person);
      const post = isNewPerson(key) ? role || "Typed for this document" : person?.other ? "Typed here in place of a listed person" : party || elsewhere ? (repeat !== "contacts" && role) || (party ?? elsewhere)!.roles.join(", ") : (isAgreement ? everyone : parties) && recorded ? "Not on the company record any more" : person && repeat !== "resolutions" && !recorded ? "From the contacts" : "";
      // Two people of one name are told apart.
      const detail = person?.other ? undefined : (party ?? elsewhere)?.detail;
      const note = [post, detail].filter(Boolean).join(", ");
      return { key, name: person ? nameOf(person) : party!.name, note, on: here.some((one) => personRecordKey(one.key) === key), added: isAgreement || (!party && !person?.other && repeat !== "resolutions" && (elsewhere !== undefined || !recorded)) };
    });
    const title = (repeat === "resolutions" ? "Resolutions" : peopleListLabel(patterns[0]!.attrs)) + (signs && !isAgreement ? " who sign" : "");
    const who = repeat === "resolutions" ? "The resolutions typed for this document." : repeat === "contacts" ? "The people this document names here." : "The current " + repeat + " on the company record.";
    // By a line of this list, not of another they are in too. While nobody is listed, whether the next one would get one.
    const isAsked = signs && (here.length === 0 || here.some((one) => asked.has(personRecordKey(personSignKey(one)))));
    const order = state.peopleOrder?.[list];
    const joined = order ? rows.filter(({ key, on }) => on && !order.includes(key)).map(({ name }) => name) : [];
    return [{ list, repeat, title, joined, signs: isAgreement ? isAsked : signs || DRAWN_LINE.test(JSON.stringify(patterns)), subtitle: AGREEMENT_SUBTITLES[repeat]?.[isAsked ? 0 : 1] ?? who + (signs ? " Each one gets a signature block." : " It prints once for " + REPEAT_LABELS[repeat] + "."), posts: [...new Set(patterns.flatMap(({ attrs }) => (repeat === "officers" ? (attrs.posts ?? []) : [])))].map(postLabel), rows }];
  });
}
