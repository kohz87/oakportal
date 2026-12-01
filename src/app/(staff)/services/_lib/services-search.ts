import { readSort } from "@/lib/sort/read-sort";
import type { SortState } from "@/lib/sort/sort-types";
import { SERVICE_SORT_KEYS } from "@/server/client-services/service-sort-keys";
import { readPage } from "@/lib/url/read-page";
import { first } from "./first-search-text";

export const SERVICE_STATUS_VIEWS = ["active", "paused", "ended", "all", "archived"] as const;
export type ServiceStatusView = (typeof SERVICE_STATUS_VIEWS)[number];

export type ServicesSearch = { q?: string; service?: string; status?: ServiceStatusView; family?: string; page?: number; sort?: SortState };

type RawSearch = Record<string, string | string[] | undefined>;

// Reads the services address. The search box matches company name, UEN or service name; the service param opens a
// drawer; status picks Active (default), Paused, Ended, All or Archived; family keeps one service family; sort and dir order the table by a column.
export function parseServicesSearch(raw: RawSearch): ServicesSearch {
  const status = first(raw.status, 20);
  return {
    q: first(raw.q, 100),
    service: first(raw.service, 64),
    status: (SERVICE_STATUS_VIEWS as readonly string[]).includes(status ?? "") && status !== "active" ? (status as ServiceStatusView) : undefined,
    family: first(raw.family, 200),
    page: readPage(raw.page) > 1 ? readPage(raw.page) : undefined,
    sort: readSort(raw, SERVICE_SORT_KEYS),
  };
}
