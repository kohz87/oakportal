import Link from "next/link";
import type { ServiceStatusCounts } from "@/server/client-services/count-services-by-status";
import { servicesHref } from "../_lib/services-href";
import { SERVICE_STATUS_VIEWS, type ServicesSearch } from "../_lib/services-search";

const STATUS_LABELS = { active: "Active", paused: "Paused", ended: "Ended", all: "All", archived: "Archived" } as const;

// The service status tabs (Active, Paused, Ended, All, Archived) with their counts. Links, so the choice lives in the URL
// and keeps the search and the family.
export function ServicesSwitches({ search, counts }: { search: ServicesSearch; counts: ServiceStatusCounts }) {
  const status = search.status ?? "active";
  return (
    <nav className="seg" aria-label="Service status">
      {SERVICE_STATUS_VIEWS.map((value) => (
        <Link key={value} href={servicesHref(search, { status: value, service: undefined })} className={value === status ? "on" : undefined} aria-current={value === status ? "page" : undefined}>
          {STATUS_LABELS[value]}
          {value === "active" || value === "paused" || value === "ended" ? <span className="n">{counts[value]}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
