import Link from "next/link";
import { EmptyState, ListRow, Pill } from "@/components/ui";
import type { FamilyGroup } from "@/server/client-services/group-services-by-family";
import { serviceStatusView } from "../_lib/service-status";
import { servicesHref } from "../_lib/services-href";
import type { ServicesSearch } from "../_lib/services-search";

// Services grouped by service family: one card per family listing the client, the service and its status.
export function ServicesFamilies({ groups, search }: { groups: FamilyGroup[]; search: ServicesSearch }) {
  if (groups.length === 0) return <EmptyState title="No services in this view" description="Try another status or clear the search." />;
  return (
    <>
      {groups.map((group) => (
        <section key={group.familyName} className="card">
          <h2>
            {group.familyName} <span className="mut">{group.services.length}</span>
          </h2>
          {group.services.map((service) => {
            const view = serviceStatusView(service.status);
            return (
              <ListRow
                key={service.id}
                title={<Link href={servicesHref(search, { service: service.id })} scroll={false}>{service.serviceName}</Link>}
                subtitle={<Link href={"/companies/" + service.companyId}>{service.companyName}</Link>}
                right={<Pill tone={view.tone}>{view.label}</Pill>}
              />
            );
          })}
        </section>
      ))}
    </>
  );
}
