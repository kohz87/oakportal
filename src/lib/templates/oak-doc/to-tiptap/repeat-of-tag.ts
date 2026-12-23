import { officerRolesForTag } from "@/lib/templates/oak-doc/officer-roles-for-tag";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

export type TagRepeat = { kind: SectionRepeat } | { officer: string } | null;

// What a Word repeating section becomes: a repeated section, or for officers of named posts ("repeat.officers.secretary") one person who
// is asked for ("secretary"). Null when Oakportal has neither.
export function repeatOfTag(tag: string): TagRepeat {
  if (tag === "repeat.directors") return { kind: "directors" };
  if (tag === "repeat.shareholders") return { kind: "shareholders" };
  if (tag === "repeat.contacts" || tag.startsWith("repeat.contacts.")) return { kind: "contacts" };
  if (tag === "repeat.signers") return { kind: "signers" };
  if (tag === "repeat.authorisedRepresentatives") return { kind: "authorisedRepresentatives" };
  const roles = officerRolesForTag(tag);
  return roles && roles.length > 0 ? { officer: roles.join("_").toLowerCase() } : null;
}
