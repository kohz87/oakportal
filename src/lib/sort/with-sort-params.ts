import type { SortState } from "./sort-types";

// The list's link with its column order added (?sort= and ?dir=), for a pager that must keep the order while it moves between pages.
export function withSortParams(baseHref: string, sort: SortState | undefined): string {
  if (!sort) return baseHref;
  const [path, query = ""] = baseHref.split("?");
  const params = new URLSearchParams(query);
  params.set("sort", sort.key);
  if (sort.dir === "desc") params.set("dir", "desc");
  else params.delete("dir");
  return path + "?" + params.toString();
}
