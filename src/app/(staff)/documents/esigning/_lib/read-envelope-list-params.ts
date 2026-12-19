import { isEnvelopeTab } from "@/server/esigning/is-envelope-tab";
import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";
import { ENVELOPE_SORT_KEYS } from "@/server/esigning/envelope-sort-keys";
import { readSort } from "@/lib/sort/read-sort";
import type { SortState } from "@/lib/sort/sort-types";
import { firstSearchValue } from "./first-search-value";

export type EnvelopeListView = "table" | "cards";

export interface EnvelopeListParams {
  tab: EnvelopeTabKey;
  q: string;
  /** The Company search: a part of the company name. */
  company: string;
  view: EnvelopeListView;
  page: number;
  /** The column the list is sorted on (?sort=&dir=), or none for the newest first. */
  sort?: SortState;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

// Reads the list state from the URL. Unknown values fall back to the defaults (all, table, page 1).
export function readEnvelopeListParams(raw: RawSearchParams): EnvelopeListParams {
  const tabText = firstSearchValue(raw, "tab");
  const tab: EnvelopeTabKey = isEnvelopeTab(tabText) ? tabText : "all";
  const view: EnvelopeListView = firstSearchValue(raw, "view") === "cards" ? "cards" : "table";
  const q = firstSearchValue(raw, "q").trim().slice(0, 200);
  const company = firstSearchValue(raw, "company").trim().slice(0, 200);
  const page = Math.max(1, Number.parseInt(firstSearchValue(raw, "page"), 10) || 1);
  const sort = readSort(raw, ENVELOPE_SORT_KEYS);
  return sort ? { tab, q, company, view, page, sort } : { tab, q, company, view, page };
}
