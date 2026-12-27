import type { LiveState } from "@/lib/live-doc/live-state-schema";

// The names of everybody in a document's lists of people, as it prints them.
export function livePeopleNames(state: LiveState): string[] {
  return Object.values(state.people).flatMap((people) => people.flatMap(({ fields }) => fields.name?.value ?? []));
}
