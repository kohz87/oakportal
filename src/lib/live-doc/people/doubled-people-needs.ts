import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { doubledPeople } from "./doubled-people";
import { peopleListLabel } from "./people-list-label";
import { repeatedSections } from "./repeated-sections";

// Somebody typed into a list who has the email of another there, in words: they are one person, who would sign twice.
export function doubledPeopleNeeds(state: LiveState): string[] {
  return Object.entries(state.people).flatMap(([list, people]) => {
    const pattern = repeatedSections(state, list)[0];
    if (!pattern || pattern.attrs.repeat === "resolutions") return [];
    const named = (one: (typeof people)[number]) => one.fields.name?.value.trim() || "somebody without a name";
    return doubledPeople(people).map(([one, other]) => named(one) + " and " + named(other) + " under " + peopleListLabel(pattern.attrs) + " have the same email. Take one of them out, or change the email.");
  });
}
