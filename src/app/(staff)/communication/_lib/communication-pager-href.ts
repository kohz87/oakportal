import type { SortState } from "@/lib/sort/sort-types";
import { withSort } from "@/components/ui/with-sort";
import { communicationHref } from "./communication-href";
import type { CommunicationFilters } from "./parse-communication-filters";

// The base link of one of the two pagers on the Communication page: the filters and the sort (shared by both tables), and the page the
// OTHER table is on, so paging the emails leaves the calls where they are. The pager adds its own page name to it.
export function communicationPagerHref(filters: CommunicationFilters, sort: SortState | undefined, other: { param: "emailPage" | "logPage"; page: number }): string {
  const sorted = withSort(communicationHref(filters), sort);
  if (other.page <= 1) return sorted;
  const [path, query = ""] = sorted.split("?");
  const params = new URLSearchParams(query);
  params.set(other.param, String(other.page));
  return path + "?" + params.toString();
}
