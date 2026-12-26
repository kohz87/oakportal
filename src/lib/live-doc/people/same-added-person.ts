import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// Whether somebody a list does not offer by itself is still the one who was added to it by hand: found in the same place (the company or the contacts) and with the same
// post, or one that was typed for them. Whoever was listed for a post they have lost is not.
export function sameAddedPerson(kept: LivePerson, found: LivePerson): boolean {
  const role = kept.fields.role;
  const places = (one: LivePerson) => new Set(Object.values(one.fields).map((field) => field.source));
  return kept.key === found.key && role !== undefined && (role.source === "person" || role.value === found.fields.role?.value) && places(kept).has("company") === places(found).has("company");
}
