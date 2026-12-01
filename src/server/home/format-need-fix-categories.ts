// " (a, b and c)" for the kinds of trouble, or nothing when there are none.
export function formatNeedFixCategories(categories: readonly string[]): string {
  if (categories.length === 0) return "";
  const last = categories[categories.length - 1];
  return " (" + (categories.length === 1 ? last : categories.slice(0, -1).join(", ") + " and " + last) + ")";
}
