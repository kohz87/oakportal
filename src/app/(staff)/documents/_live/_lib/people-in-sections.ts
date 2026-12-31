import type { LiveDocument } from "@/lib/live-doc/live-document";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { rowOfSection } from "@/lib/live-doc/sections/row-of-section";
import { textSectionAttrs } from "@/lib/live-doc/text-section-attrs";
import type { LivePeopleList } from "./live-people-lists";

// The lists of people that one row of the list of sections prints, by the id of that row: their switches stand under it. A list that several rows print is none of theirs, for a switch there takes somebody out of all of them.
export function peopleInSections({ doc, state }: LiveDocument, lists: readonly LivePeopleList[]): Map<string, LivePeopleList[]> {
  const found = new Map<string, LivePeopleList[]>();
  const inText = textSectionAttrs(doc);
  for (const one of lists) {
    const [row, ...others] = new Set(repeatedSections(state, one.list).map(({ attrs }) => rowOfSection(state, inText, attrs.id)));
    if (row && others.length === 0) found.set(row, [...(found.get(row) ?? []), one]);
  }
  return found;
}
