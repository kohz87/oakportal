import type { SortState } from "@/lib/sort/sort-types";

// The link a column header opens: the list's own link (filters included) with this column as the order. Clicking the active
// column's header turns ascending into descending, and descending back to the list's default order. The page number is dropped.
export function sortHref(baseHref: string, key: string, current: SortState | undefined): string {
  const [path, query = ""] = baseHref.split("?");
  const params = new URLSearchParams(query);
  params.delete("page");
  params.delete("sort");
  params.delete("dir");
  if (!current || current.key !== key) params.set("sort", key);
  else if (current.dir === "asc") {
    params.set("sort", key);
    params.set("dir", "desc");
  }
  const text = params.toString();
  return text ? path + "?" + text : path;
}
