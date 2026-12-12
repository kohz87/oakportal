import Link from "next/link";
import type { ServiceStatusCounts } from "@/server/client-services/count-services-by-status";
import { servicesHref } from "../_lib/services-href";
import { SERVICE_STATUS_VIEWS, type ServicesSearch, type ServiceStatusView } from "../_lib/services-search";

const STATUS_LABELS = { active: "Active", paused: "Paused", ended: "Ended", all: "All", archived: "Archived" } as const;
const TABS = SERVICE_STATUS_VIEWS.filter((value) => value !== "archived");

// The service status tabs (Active, Paused, Ended, All) with their counts, as in the mockup; Archived sits in the table's "..." menu, and its view is named by a chip that leads back. All are links, so the choice lives in the URL and keeps the search and the family.
export function ServicesSwitches({ search, counts }: { search: ServicesSearch; counts: ServiceStatusCounts }) {
  const status: ServiceStatusView = search.status ?? "active";
  return (
    <>
      <nav className="seg" aria-label="Service status">
        {TABS.map((value) => (
          <Link key={value} href={servicesHref(search, { status: value, service: undefined })} className={value === status ? "on" : undefined} aria-current={value === status ? "page" : undefined}>
            {STATUS_LABELS[value]}
            {value === "active" || value === "paused" || value === "ended" ? <span className="n">{counts[value]}</span> : null}
          </Link>
        ))}
      </nav>
      {status === "archived" ? (
        <Link href={servicesHref(search, { status: undefined, service: undefined })} className="chip on filter-chip" aria-current="page">
          Archived services<span aria-hidden="true">×</span>{" "}
          <span className="sr-only">Back to active services</span>
        </Link>
      ) : null}
    </>
  );
}
