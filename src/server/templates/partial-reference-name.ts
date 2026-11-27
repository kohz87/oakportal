import { randomBytes } from "node:crypto";

export const PARTIAL_NAME_MAX = 100;
// Room kept for a "-NN" collision suffix under the 100 limit.
const SUFFIX_ROOM = 8;

// The reference name ({{> name}}) made from the name a person typed: lower-case Latin letters and digits joined by dashes, starting
// with a letter, at most 92 characters (room for a "-NNN" suffix under the 100 limit, "partial-" included in that count). A name
// with no Latin letters or digits at all (for example Chinese text or only punctuation) gets "partial-" and a short random code,
// so two such names never collide.
export function partialReferenceName(displayName: string, randomCode: () => string = () => randomBytes(3).toString("hex")): string {
  const slug = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug === "") return "partial-" + randomCode();
  const named = /^[a-z]/.test(slug) ? slug : "partial-" + slug;
  return named.slice(0, PARTIAL_NAME_MAX - SUFFIX_ROOM).replace(/-+$/g, "");
}
