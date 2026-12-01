// The roles an officers list is limited to: "repeat.officers" is any role (empty list), "repeat.officers.secretary+ceo" those roles
// (as stored: SECRETARY, CEO). Null when the tag is not an officers list.
export function officerRolesForTag(tag: string): string[] | null {
  if (tag === "repeat.officers") return [];
  if (!tag.startsWith("repeat.officers.")) return null;
  const slugs = tag.slice("repeat.officers.".length).split("+");
  if (slugs.some((slug) => !/^[a-z][a-z-]*$/.test(slug))) return null;
  return slugs.map((slug) => slug.toUpperCase().replace(/-/g, "_"));
}
