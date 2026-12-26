import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { makePersonCopy } from "@/lib/live-doc/people/make-person-copy";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { sameJson } from "@/lib/live-doc/same-json";
import { loadLivePeople } from "./load-live-people";

// The document made from the answers with whoever was taken out of its lists on the page (shown) after somebody wrote about them, as the records have them now, so that those words can go with it for when they come
// back (align-live.ts). Whoever this person cannot put back, because they left the company or may not be read, is left out: nothing of them prints either way.
export async function withRemovedPeople(ctx: Ctx, input: { made: LiveDocument; shown: LiveDocument; companyId: string }): Promise<LiveDocument> {
  let live = input.made;
  for (const [list, people] of Object.entries(input.shown.state.removedPeople)) {
    const patterns = repeatedSections(input.made.state, list);
    if (patterns.length === 0 || patterns[0]!.attrs.repeat === "resolutions") continue;
    const here = new Set((input.made.state.people[list] ?? []).map(({ key }) => key));
    for (const { parked, ...person } of people) {
      if (here.has(person.key)) continue;
      const isTyped = Object.entries(person.fields).some(([key, field]) => field.source === "person" && !key.startsWith("item."));
      const isWritten = Object.values(parked).some((copy) => !patterns.some((pattern) => sameJson(makePersonCopy(pattern, person), copy)));
      if (!isTyped && !isWritten) continue;
      const read = await loadLivePeople(ctx, { companyId: input.companyId, patterns, detailsNeeded: false, keys: [personRecordKey(person.key)] }).catch((err: unknown) => {
        if (err instanceof AppError) return [];
        throw err;
      });
      const now = read.find(({ key }) => key === person.key);
      if (now) live = removePerson(addPerson(live, list, now), list, now.key);
    }
  }
  return live;
}
