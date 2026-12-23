import { OFFICER_POSTS, type OfficerPost } from "@/lib/templates/repeats/officer-posts";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

export type TagRepeat = { kind: SectionRepeat; posts?: OfficerPost[] } | null;

// What a Word repeating section becomes: a repeated section, for officers with the posts it names ("repeat.officers.secretary+ceo"), in the order it names them, because the tag is
// also the name its picked people are kept under. Null when Oakportal has no such list, or no such post.
export function repeatOfTag(tag: string): TagRepeat {
  if (tag === "repeat.directors") return { kind: "directors" };
  if (tag === "repeat.shareholders") return { kind: "shareholders" };
  if (tag === "repeat.contacts" || tag.startsWith("repeat.contacts.")) return { kind: "contacts" };
  if (tag === "repeat.signers") return { kind: "signers" };
  if (tag === "repeat.authorisedRepresentatives") return { kind: "authorisedRepresentatives" };
  if (tag === "repeat.officers") return { kind: "officers" };
  if (!tag.startsWith("repeat.officers.")) return null;
  const named = tag.slice("repeat.officers.".length).split("+");
  const posts = named.flatMap((name) => OFFICER_POSTS.filter((post) => post === name));
  return posts.length === named.length && new Set(posts).size === posts.length ? { kind: "officers", posts } : null;
}
