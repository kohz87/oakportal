import type { Ctx } from "@/lib/ctx/types";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { addListedPerson } from "@/lib/live-doc/people/add-listed-person";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { dropListedPerson } from "@/lib/live-doc/people/drop-listed-person";
import { listOwnedNodes } from "@/lib/live-doc/people/list-owned-nodes";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { livePersonRow } from "@/lib/live-doc/people/live-person-row";
import { madeLineWords } from "@/lib/live-doc/people/made-line-words";
import type { MovedPeople } from "@/lib/live-doc/people/moved-people-text";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { readFrom } from "@/lib/live-doc/people/read-from";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { joinedListedPeople } from "@/lib/live-doc/people/joined-listed-people";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { updatePerson } from "@/lib/live-doc/people/update-person";
import { sameAddedPerson } from "@/lib/live-doc/people/same-added-person";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { addedPick } from "@/lib/templates/party/added-pick";
import { documentListRule } from "@/lib/templates/party/document-list-rule";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import { assertPersonRulesDecided } from "@/lib/templates/repeats/assert-person-rules-decided";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { toRepeatRows } from "@/lib/templates/repeats/to-repeat-rows";
import { newSignatureId } from "@/lib/templates/signatures/new-signature-id";
import { readPickedPeople } from "../people/read-picked-people";
import { listNewPeople } from "./list-new-people";

// The document with everybody in its lists as the records have them now. listed holds the company's own lists, for those an {{#each}} wrote
// out. Whoever has left is taken out: from a repeated section with their copy kept, from an {{#each}} line by line, without what somebody wrote
// (made is the document as it was made; without it every line counts as written on). Whoever joined since is named, and put in only with
// addJoined. What somebody typed about a person who is still there stays, and so does somebody typed in a listed person's place. An agreement's signers
// and representatives are its own choice (refresh-live-agreement.ts), unless the document has a list of its own (own).
export async function refreshLivePeople(
  ctx: Ctx,
  input: { live: LiveDocument; made: LiveDocument | null; companyId: string; listed: Readonly<Record<string, readonly LivePerson[]>>; own?: ReadonlySet<string>; addJoined: boolean; at: string; byId: string | null },
): Promise<{ live: LiveDocument; moved: MovedPeople }> {
  let { live } = input;
  const { companyId, listed, own, addJoined, at, byId } = input;
  const moved: MovedPeople = { left: [], joined: [], added: [] };
  const words = input.made ? madeLineWords(input.made) : new Set<string>();
  const nameOf = (person: LivePerson) => person.fields.name?.value || "Somebody";
  // Whoever joined comes in first: in a written-out list their lines are copied from those of somebody who may be about to go.
  const join = (person: LivePerson, add: () => LiveDocument | null) => {
    const next = addJoined ? add() : null;
    if (next) live = next;
    (next ? moved.added : moved.joined).push(nameOf(person));
  };
  for (const [list, people] of Object.entries(live.state.people)) {
    const repeat = listRepeat(list);
    if (repeat === "resolutions" || (isAgreementRepeat(repeat) && !own?.has(list))) continue;
    const known = [...people, ...(live.state.removedPeople[list] ?? [])];
    const patterns = repeat ? repeatedSections(live.state, list) : [];
    const shown = patterns.some(({ attrs }) => live.state.sections[attrs.id]!.on);
    const inText = new Set(listOwnedNodes(live.doc).filter((one) => one.list === list).map((one) => one.key));
    const rule = patterns[0] && documentListRule(repeatListTag(patterns[0].attrs) ?? "");
    let now = listed[list] ?? [];
    if (repeat) {
      if (!rule) continue;
      const read = async (keys: string[]) => toRepeatRows((await readPickedPeople(ctx, { companyId, keys, rule })).items).map((person) => toLivePerson(person));
      now = await read([...new Set(people.map((one) => personRecordKey(one.key)))]);
      // A key from before may stand for posts and holdings that only had the name in common (readFrom): each is read by its own, and keeps the key it has here.
      const apart = people.flatMap((one) => (now.some((known) => known.key === one.key) ? [] : [{ one, own: readFrom(one) }])).filter(({ own }) => own !== null);
      if (apart.length > 0) {
        const own = await read([...new Set(apart.map((each) => each.own!))]);
        now = [...now, ...apart.flatMap((each) => own.filter(({ key }) => key === each.own).map((found) => ({ ...found, key: each.one.key })))];
      }
      // Somebody added by hand never had the post the list is for, so they are looked for wherever the company or the contacts have them.
      const others = people.filter((one) => !now.some((known) => known.key === one.key));
      if (others.length > 0) now = [...now, ...(await read(others.map((one) => addedPick(personRecordKey(one.key))))).filter((one) => others.some((known) => sameAddedPerson(known, one)))];
      const joined = shown ? await read(await listNewPeople(ctx, { companyId, rule, known })) : [];
      for (const person of joined) join(person, () => {
        if (live.state.emptyDetails) assertPersonRulesDecided(patterns.map(({ attrs }) => attrs), () => [livePersonRow(person, list)]);
        return addPerson(live, list, person);
      });
    } else if (inText.size > 0) {
      for (const person of joinedListedPeople(known, now)) join(person, () => addListedPerson(live, list, person, words, newSignatureId));
    }
    for (const person of people) {
      // A row without whose record it is cannot be found again, and somebody typed here has none, so it stays as it is.
      if (person.other || isNewPerson(person.key) || (!repeat && !person.idKey)) continue;
      const found = now.find((one) => (repeat ? one.key === person.key : one.idKey === person.idKey));
      const sources = (one: LivePerson) => Object.values(one.fields).map((field) => field.source);
      // In a list that takes any contact, a director who left is still a contact; they were not picked as one.
      const stillListed = found && !(sources(person).includes("company") && sources(found).includes("contact"));
      if (stillListed) live = { ...live, state: updatePerson(live.state, list, person, found, { at, byId }) };
      else {
        if (shown || inText.has(person.key)) moved.left.push(nameOf(person));
        live = repeat ? removePerson(live, list, person.key) : dropListedPerson(live, list, person.key, words);
      }
    }
  }
  return { live, moved };
}
