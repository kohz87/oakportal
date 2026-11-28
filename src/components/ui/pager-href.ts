// The link for one page of a list: the list's own link (filters included) with ?page=N added. Page 1 leaves it out.
export function pagerHref(baseHref: string, page: number): string {
  const [path, query = ""] = baseHref.split("?");
  const params = new URLSearchParams(query);
  params.delete("page");
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? path + "?" + text : path;
}
