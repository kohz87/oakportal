import { ActiveFilterChips } from "@/components/ui";
import { servicesHref } from "../_lib/services-href";
import type { ServicesSearch } from "../_lib/services-search";

// The active client search as a removable chip.
export function ServicesSearchActive({ search }: { search: ServicesSearch }) {
  if (!search.q) return null;
  return <ActiveFilterChips items={[{ key: "q", label: "Search: " + search.q, href: servicesHref(search, { q: undefined }) }]} />;
}
