// Templates in one category (or "All") whose name contains the search text.
export function filterTemplates<T extends { name: string; category: string }>(
  templates: readonly T[],
  category: string,
  query: string,
): T[] {
  const term = query.trim().toLowerCase();
  return templates.filter(
    (template) =>
      (category === "All" || template.category === category) &&
      (term === "" || template.name.toLowerCase().includes(term)),
  );
}

