import { withSearchParam } from "./with-search-param";

// The address after a search change: the search text set (or removed when blank) and page dropped, because page 3 of the
// old results means nothing for the new ones. Every other parameter keeps its place.
export function liveSearchHref(pathname: string, search: string, param: string, value: string): string {
  const query = withSearchParam(withSearchParam(search.replace(/^\?/, ""), param, value), "page", null);
  return query ? pathname + "?" + query : pathname;
}
