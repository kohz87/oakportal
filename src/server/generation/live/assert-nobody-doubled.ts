import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { doubledPeople } from "@/lib/live-doc/people/doubled-people";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { loadPersonOf } from "../people/load-person-of";

// Refuses an edit that puts one person into a list a second time, whichever way they came: by their post, as a contact, or typed with the same email. Who stood there twice before may stay.
export async function assertNobodyDoubled(ctx: Ctx, input: { before: LiveDocument; after: LiveDocument; companyId: string | null }): Promise<void> {
  const { before, after, companyId } = input;
  const lists = Object.keys(after.state.people).filter((list) => {
    const repeat = repeatedSections(before.state, list)[0]?.attrs.repeat;
    return after.state.people[list]!.length > 1 && repeat && repeat !== "resolutions";
  });
  if (lists.length === 0) return;
  const personOf = companyId ? await loadPersonOf(ctx, companyId) : undefined;
  for (const list of lists) {
    const pairs = (live: LiveDocument) => doubledPeople(live.state.people[list] ?? [], personOf);
    const were = new Set(pairs(before).map(([one, other]) => one.key + "\n" + other.key));
    const added = pairs(after).find(([one, other]) => !were.has(one.key + "\n" + other.key) && !were.has(other.key + "\n" + one.key));
    if (added) throw new ValidationError((added[1].fields.name?.value.trim() || "Somebody") + " is in the list twice. Take one of the two out, or change the email if they are not the same person.");
  }
}
