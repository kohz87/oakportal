import { sameJson } from "@/lib/live-doc/same-json";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { liveListName } from "./live-list-name";
import { makePersonCopy } from "./make-person-copy";
import { personCopyId } from "./person-copy-id";
import { withPatternFields } from "./with-pattern-fields";

// Whoever was taken out of a document, with their copies of these repeated sections (ids) as the sections are made now (fresh): what somebody wrote in one stays. Null when such words have no copy any more.
export function followParkedCopies(mine: LiveState, fresh: LiveState, ids: readonly string[]): LiveState["removedPeople"] | null {
  const pairs = ids.flatMap((id): [was: SectionNode, now: SectionNode | null][] => {
    const was = mine.sections[id]!.pattern;
    return was ? [[was, fresh.sections[id]!.pattern]] : [];
  });
  if (pairs.length === 0) return mine.removedPeople;
  const removedPeople = { ...mine.removedPeople };
  for (const [list, people] of Object.entries(removedPeople)) {
    const next: typeof people = [];
    for (const one of people) {
      const parked = { ...one.parked };
      let person = one;
      for (const [was, now] of pairs.filter(([pattern]) => liveListName(pattern.attrs) === list)) {
        const id = personCopyId(was.attrs.id, one.key);
        const old = parked[id];
        delete parked[id];
        const isWritten = old !== undefined && !sameJson(old.content ?? [], makePersonCopy(was, one)?.content ?? []);
        const stays = now !== null && liveListName(now.attrs) === list;
        if (stays) person = withPatternFields(person, [now]) as typeof one;
        const copy = stays ? makePersonCopy(now, person) : null;
        if (isWritten && !copy) return null;
        if (copy) parked[id] = isWritten ? { ...copy, content: old.content } : copy;
      }
      next.push({ ...person, parked });
    }
    removedPeople[list] = next;
  }
  return removedPeople;
}
