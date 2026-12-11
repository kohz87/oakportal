import type { ServicesSearch } from "./services-search";

// The /services address with some values changed. Empty values and the default (Active) are left out. The page is kept
// (so opening or closing a service stays on it), and so is the column sort, unless the search, status or family changes, which starts at page 1.
export function servicesHref(current: ServicesSearch, changes: Partial<ServicesSearch> & { assign?: "owner" } = {}): string {
  const resetsPage = "q" in changes || "status" in changes || "family" in changes;
  const next: ServicesSearch = { ...current, ...changes };
  if (resetsPage && !("page" in changes)) next.page = undefined;
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.status && next.status !== "active") params.set("status", next.status);
  if (next.family) params.set("family", next.family);
  if (next.sort) {
    params.set("sort", next.sort.key);
    if (next.sort.dir === "desc") params.set("dir", "desc");
  }
  if (next.page && next.page > 1) params.set("page", String(next.page));
  if (next.service) params.set("service", next.service);
  // Only ever from the changes: it is not part of the list's state, so no other link carries it.
  if (changes.assign) params.set("assign", changes.assign);
  const query = params.toString();
  return query ? "/services?" + query : "/services";
}
