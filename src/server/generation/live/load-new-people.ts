import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { wasReadAnew } from "@/lib/live-doc/people/was-read-anew";
import { loadLivePeople } from "./load-live-people";

// The people an edited document has that the stored one had not, as the records give them now: what the browser says of them is compared with
// this, never taken. Somebody brought back is read again too, so one who has left the company meanwhile is refused by name. Resolutions are no
// people: one that was taken out may simply return.
export async function loadNewPeople(ctx: Ctx, input: { before: LiveDocument; after: LiveDocument; companyId: string | null }): Promise<Record<string, LivePerson[]>> {
  const { before, after, companyId } = input;
  const fresh: Record<string, LivePerson[]> = {};
  for (const list of new Set([...Object.keys(after.state.people), ...Object.keys(after.state.removedPeople)])) {
    const sections = repeatedSections(before.state, list);
    if (sections.length === 0 || sections[0]!.attrs.repeat === "resolutions") continue;
    const were = before.state.people[list] ?? [];
    const here = new Set(were.filter((old) => !(after.state.people[list] ?? []).some((one) => one.key === old.key && wasReadAnew(old, one))).map((one) => one.key));
    const known = new Set([...were.map((one) => one.key), ...(before.state.removedPeople[list] ?? []).map((one) => one.key)]);
    const added = [...(after.state.people[list] ?? []).filter((one) => !here.has(one.key)), ...(after.state.removedPeople[list] ?? []).filter((one) => !known.has(one.key))];
    const keys = [...new Set(added.map((one) => personRecordKey(one.key)))];
    if (keys.length === 0) continue;
    if (!companyId) throw new ValidationError("This document has no company, so nobody can be added to it.");
    fresh[list] = await loadLivePeople(ctx, { companyId, patterns: sections, detailsNeeded: before.state.emptyDetails !== undefined, keys });
  }
  return fresh;
}
