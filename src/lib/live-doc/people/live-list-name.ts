import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The name liveState.people keeps a repeated section's list under: "directors", or "contacts.zz_agents" for the contacts of a section of that
// name. Null for a section that does not repeat. Sections that print the same list share the name (repeatListTag).
export function liveListName(section: Pick<SectionAttrs, "id" | "title" | "repeat">): string | null {
  return repeatListTag(section)?.slice("repeat.".length).replaceAll("-", "_") ?? null;
}
