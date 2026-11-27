import { Card, KeyValue, ListRow, Pill } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface AddressesCardProps {
  view: CompanyView;
}

// "Addresses and activity" (mockup): registered and mailing address and the primary activity. Any other or past
// address is listed below them.
export function AddressesCard({ view }: AddressesCardProps) {
  const c = view.company;
  const current = (type: string) => view.addresses.find((a) => a.isCurrent && a.addressType === type);
  const registered = current("REGISTERED_OFFICE");
  const mailing = current("MAILING");
  const shown = new Set([registered?.id, mailing?.id]);
  const others = view.addresses.filter((a) => !shown.has(a.id));
  const activity = c.primarySsicCode ? c.primarySsicCode + " " + (c.primarySsicDescription ?? "") : (c.primarySsicDescription ?? "Not set");
  return (
    <Card title="Addresses and activity">
      <KeyValue
        pairs={[
          ["Registered", registered?.fullAddress ?? "Not set"],
          ["Mailing", mailing?.fullAddress ?? "Same as registered"],
          ["Primary activity", activity.trim()],
        ]}
      />
      {others.length > 0 ? (
        <div className="list">
          {others.map((address) => (
            <ListRow
              key={address.id}
              title={humanizeEnum(address.addressType)}
              subtitle={address.fullAddress}
              right={<Pill tone={address.isCurrent ? "green" : "grey"}>{address.isCurrent ? "Current" : "Past"}</Pill>}
            />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
