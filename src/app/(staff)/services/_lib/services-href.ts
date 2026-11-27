import type { ServicesSearch } from "./services-search";

// The /services address with some values changed. Empty values and the default (Active) are left out.
export function servicesHref(current: ServicesSearch, changes: Partial<ServicesSearch> = {}): string {
  const next: ServicesSearch = { ...current, ...changes };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.status && next.status !== "active") params.set("status", next.status);
  if (next.family) params.set("family", next.family);
  if (next.service) params.set("service", next.service);
  const query = params.toString();
  return query ? "/services?" + query : "/services";
}
