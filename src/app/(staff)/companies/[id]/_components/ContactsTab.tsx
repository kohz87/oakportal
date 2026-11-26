import Link from "next/link";
import { Card, DataTable, EmptyState, Pill, type DataColumn } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { LinkContactButton } from "./LinkContactButton";
import { UnlinkContactButton } from "./UnlinkContactButton";

type LinkRow = {
  id: string;
  name: string;
  type: string;
  email: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  isPoc: boolean;
  contactId: string | null;
  actions: string;
};

export interface ContactsTabProps {
  companyId: string;
  view: CompanyView;
}

// Contacts linked to the company: name, type, primary email and phone, and their role here.
export function ContactsTab({ companyId, view }: ContactsTabProps) {
  const rows: LinkRow[] = view.contacts.map((link) => ({
    id: link.id,
    name: link.contact ? link.contact.fullName : "Contact removed",
    type: humanizeEnum(link.contact?.contactType),
    email: link.email ?? "",
    phone: link.phone ?? "",
    relationship: link.relationship,
    isPrimary: link.isPrimary,
    isPoc: link.isPoc,
    contactId: link.contact ? link.contact.id : null,
    actions: "",
  }));
  const columns: DataColumn<LinkRow>[] = [
    {
      key: "name",
      label: "Name",
      render: (row) => (row.contactId ? <Link href={"/contacts/" + row.contactId}>{row.name}</Link> : row.name),
    },
    { key: "type", label: "Type" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "relationship", label: "Role" },
    {
      key: "isPrimary",
      label: "Flags",
      render: (row) => (
        <>
          {row.isPrimary ? <Pill tone="blue">Primary</Pill> : null}
          {row.isPoc ? <Pill tone="violet">POC</Pill> : null}
        </>
      ),
    },
    {
      key: "actions",
      label: "",
      render: (row) =>
        row.contactId ? (
          <UnlinkContactButton companyId={companyId} contactId={row.contactId} relationship={row.relationship} />
        ) : null,
    },
  ];
  if (!view.canReadContacts) {
    return (
      <Card title="Contact details" subtitle="People linked to this company">
        <EmptyState
          title={view.contactCount + (view.contactCount === 1 ? " contact linked" : " contacts linked")}
          description="You need permission to read contacts to see who they are."
        />
      </Card>
    );
  }
  return (
    <Card title="Contact details" subtitle="People linked to this company" actions={<LinkContactButton companyId={companyId} />}>
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No contacts linked" emptyHint="Link a contact to record who speaks for the company." />
    </Card>
  );
}
