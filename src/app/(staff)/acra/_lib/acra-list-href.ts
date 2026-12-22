// The ACRA list's own link: the search and the sort kept (page 1 leaves the page out), and the Add as prospect UEN when a row's dialog is open.
export function acraListHref(list: { query: string; sort?: { key: string; dir: "asc" | "desc" }; page: number; add?: string }): string {
  const params = new URLSearchParams();
  if (list.query) params.set("q", list.query);
  if (list.sort) {
    params.set("sort", list.sort.key);
    if (list.sort.dir === "desc") params.set("dir", "desc");
  }
  if (list.page > 1) params.set("page", String(list.page));
  if (list.add) params.set("add", list.add);
  const text = params.toString();
  return "/acra" + (text ? "?" + text : "");
}
