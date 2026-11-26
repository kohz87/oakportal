import { first } from "./first-search-text";

export const SERVICE_STATUS_VIEWS = ["active", "paused", "ended", "archived"] as const;
export type ServiceStatusView = (typeof SERVICE_STATUS_VIEWS)[number];
export type ServicesLayout = "roster" | "families";

export type ServicesSearch = { q?: string; service?: string; status?: ServiceStatusView; view?: ServicesLayout };

type RawSearch = Record<string, string | string[] | undefined>;

// Reads the services address. The search box matches company name, UEN or service name; the service param opens a
// drawer; status picks Active (default), Paused, Ended or Archived; view=families groups the services by family.
export function parseServicesSearch(raw: RawSearch): ServicesSearch {
  const status = first(raw.status, 20);
  const view = first(raw.view, 20);
  return {
    q: first(raw.q, 100),
    service: first(raw.service, 64),
    status: (SERVICE_STATUS_VIEWS as readonly string[]).includes(status ?? "") && status !== "active" ? (status as ServiceStatusView) : undefined,
    view: view === "families" ? "families" : undefined,
  };
}
