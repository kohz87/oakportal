import { isPickSuppliedKey } from "./is-pick-supplied-key";
import { partyRule } from "./party-rule";

// The lists and single pickers a Word file's control tags ask people for: a repeating section with a rule, and "selectedDirector"
// (and the like) for any value a picked person supplies.
export function pickTagsOf(controlTags: readonly string[]): string[] {
  const tags = new Set<string>();
  for (const tag of controlTags) {
    if (isPickSuppliedKey(tag)) tags.add(tag.slice(0, tag.indexOf(".")));
    else if (tag.startsWith("repeat.") && partyRule(tag)) tags.add(tag);
  }
  return [...tags];
}
