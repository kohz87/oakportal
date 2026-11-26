import Link from "next/link";
import { servicesHref } from "../_lib/services-href";
import { SERVICE_STATUS_VIEWS, type ServicesSearch } from "../_lib/services-search";

const STATUS_LABELS = { active: "Active", paused: "Paused", ended: "Ended", archived: "Archived" } as const;

// Two switches: the service status (Active, Paused, Ended, Archived) and the layout (Roster or Families). Links, so the
// choice lives in the URL and keeps the search.
export function ServicesSwitches({ search }: { search: ServicesSearch }) {
  const status = search.status ?? "active";
  const layout = search.view ?? "roster";
  return (
    <>
      <nav className="seg" aria-label="Service status">
        {SERVICE_STATUS_VIEWS.map((value) => (
          <Link key={value} href={servicesHref(search, { status: value, service: undefined })} className={value === status ? "on" : undefined} aria-current={value === status ? "page" : undefined}>
            {STATUS_LABELS[value]}
          </Link>
        ))}
      </nav>
      <nav className="seg" aria-label="Layout">
        {(["roster", "families"] as const).map((value) => (
          <Link key={value} href={servicesHref(search, { view: value === "families" ? "families" : undefined, service: undefined })} className={value === layout ? "on" : undefined} aria-current={value === layout ? "page" : undefined}>
            {value === "roster" ? "Roster" : "Families"}
          </Link>
        ))}
      </nav>
    </>
  );
}
