import { randomBytes } from "node:crypto";

// The reference name ({{> name}}) made from the name a person typed: lower-case Latin letters and digits joined by dashes, at
// most 90 characters (room for a "-2" style suffix under the 100 limit), starting with a letter. A name with no Latin letters or
// digits at all (for example Chinese text or only punctuation) gets "partial-" and a short random code, so two such names never collide.
export function partialReferenceName(displayName: string, randomCode: () => string = () => randomBytes(3).toString("hex")): string {
  const slug = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
  if (slug === "") return "partial-" + randomCode();
  return /^[a-z]/.test(slug) ? slug : "partial-" + slug;
}
