import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { dropListedPerson } from "@/lib/live-doc/people/drop-listed-person";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { updatePerson } from "@/lib/live-doc/people/update-person";
import { loadLivePeople } from "./load-live-people";

// The document with everybody in its lists as the records have them now. listed holds the company's own lists, for those an {{#each}} wrote
// out. Whoever has left is taken out, and left names them: from a repeated section with their copy kept, from an {{#each}} line by line. What
// somebody typed about a person who is still there stays.
export async function refreshLivePeople(
  ctx: Ctx,
  input: { live: LiveDocument; companyId: string; listed: Readonly<Record<string, readonly LivePerson[]>>; at: string; byId: string | null },
): Promise<{ live: LiveDocument; left: string[] }> {
  let { live } = input;
  const left: string[] = [];
  const { companyId, listed, ...by } = input;
  const read = async (list: string, keys: string[]): Promise<LivePerson[]> => {
    try {
      return await loadLivePeople(ctx, { companyId, state: live.state, list, keys });
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      // Somebody is gone. Reading them one by one tells who.
      if (keys.length === 1) return [];
      const each: LivePerson[] = [];
      for (const key of keys) each.push(...(await read(list, [key])));
      return each;
    }
  };
  for (const [list, people] of Object.entries(live.state.people)) {
    const repeat = listRepeat(list);
    if (people.length === 0 || repeat === "resolutions" || (repeat && repeatedSections(live.state, list).length === 0)) continue;
    const now = repeat ? await read(list, [...new Set(people.map((one) => personRecordKey(one.key)))]) : (listed[list] ?? []);
    for (const person of people) {
      // A row without whose record it is cannot be found again, so it stays as it is.
      if (!repeat && !person.idKey) continue;
      const found = now.find((one) => (repeat ? one.key === person.key : one.idKey === person.idKey));
      const sources = (one: LivePerson) => Object.values(one.fields).map((field) => field.source);
      // In a list that takes any contact, a director who left is still a contact; they were not picked as one.
      const stillListed = found && !(sources(person).includes("company") && sources(found).includes("contact"));
      if (stillListed) live = { ...live, state: updatePerson(live.state, list, person, found, by) };
      else {
        left.push(person.fields.name?.value || "Somebody");
        live = repeat ? removePerson(live, list, person.key) : dropListedPerson(live, list, person.key);
      }
    }
  }
  return { live, left };
}
