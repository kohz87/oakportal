import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface AddressesCardProps {
  view: CompanyView;
}

export function AddressesCard({ view }: AddressesCardProps) {
  return (
    <Card title="Addresses" subtitle="Registered office, mailing and business">
      {view.addresses.length === 0 ? (
        <EmptyState title="No addresses recorded" />
      ) : (
        <div className="list">
          {view.addresses.map((address) => (
            <ListRow
              key={address.id}
              title={humanizeEnum(address.addressType)}
              subtitle={address.fullAddress}
              right={<Pill tone={address.isCurrent ? "green" : "grey"}>{address.isCurrent ? "Current" : "Past"}</Pill>}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
