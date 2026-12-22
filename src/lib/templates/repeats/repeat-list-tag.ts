import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The list a repeated section prints, by the tag Word templates use for it, or null for a section that does not repeat. Contact sections of the
// same name list the same people; a name with no plain letters falls back to the section's id.
export function repeatListTag({ id, title, repeat }: Pick<SectionAttrs, "id" | "title" | "repeat">): string | null {
  if (repeat === null) return null;
  if (repeat !== "contacts") return "repeat." + repeat;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return "repeat.contacts." + (slug === "" || slug.length > 80 ? id : slug);
}
