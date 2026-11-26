import { Card, EmptyState, ListRow } from "@/components/ui";
import type { CompanyView } from "./company-view";

export interface SummaryContactsCardProps {
  companyId: string;
  view: CompanyView;
}

export function SummaryContactsCard({ companyId, view }: SummaryContactsCardProps) {
  const href = "/companies/" + companyId + "?tab=contacts";
  return (
    <Card title="Contacts" subtitle="People linked to this company">
      {!view.canReadContacts ? (
        <EmptyState
          title={view.contactCount + (view.contactCount === 1 ? " contact linked" : " contacts linked")}
          description="You need permission to read contacts to see who they are."
        />
      ) : view.contacts.length === 0 ? (
        <EmptyState title="No contacts linked" />
      ) : (
        <div className="list">
          {view.contacts.map((link) => (
            <ListRow
              key={link.id}
              title={link.contact ? link.contact.fullName : "Contact removed"}
              subtitle={link.relationship + (link.isPrimary ? " · Primary" : "")}
              href={href}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
