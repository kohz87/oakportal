import type { SortState } from "@/lib/sort/sort-types";

// A list link with its sort added (?sort=key&dir=desc), for the pager links so the next page keeps the order. No sort leaves the link as it is.
export function withSort(baseHref: string, sort: SortState | undefined): string {
  if (!sort) return baseHref;
  const [path, query = ""] = baseHref.split("?");
  const params = new URLSearchParams(query);
  params.set("sort", sort.key);
  if (sort.dir === "desc") params.set("dir", "desc");
  else params.delete("dir");
  return path + "?" + params.toString();
}
