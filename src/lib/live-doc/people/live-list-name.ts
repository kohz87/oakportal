import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The name liveState.people keeps a repeated section's list under: its tag ("repeat.directors", "repeat.contacts.zz_agents"), as a field key may
// be written. The tag's own first part keeps it apart from the lists an {{#each}} wrote out ("shareholders"). Null for a section that does not
// repeat. Sections that print the same list share the name.
export function liveListName(section: Pick<SectionAttrs, "id" | "title" | "repeat" | "posts">): string | null {
  return repeatListTag(section)?.replaceAll("-", "_").replaceAll("+", "__") ?? null;
}
