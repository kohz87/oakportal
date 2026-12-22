// The link for one page of a list: the list's own link (filters included) with ?page=N added. Page 1 leaves it out. A page with two
// lists names each one's page (for example emailPage), and the other list's page stays in the link.
export function pagerHref(baseHref: string, page: number, param = "page"): string {
  const [path, query = ""] = baseHref.split("?");
  const params = new URLSearchParams(query);
  params.delete(param);
  if (page > 1) params.set(param, String(page));
  const text = params.toString();
  return text ? path + "?" + text : path;
}
