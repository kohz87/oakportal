import Link from "next/link";
import { Card, DataTable, EmptyState, Pill, type DataColumn } from "@/components/ui";
import { codeLabel } from "@/lib/labels/code-label";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { ContactValueLink } from "../../../_shared/ContactValueLink";
import type { CompanyView } from "./company-view";
import { ContactRowActions } from "./ContactRowActions";
import { groupContactLinks, type ContactPersonRow } from "./group-contact-links";
import { LinkContactButton } from "./LinkContactButton";

export interface ContactsTabProps {
  companyId: string;
  view: CompanyView;
}

const columns: DataColumn<ContactPersonRow>[] = [
  {
    key: "name",
    label: "Name",
    render: (row) => <b>{row.contactId ? <Link href={"/contacts/" + row.contactId}>{row.name}</Link> : row.name}</b>,
    title: (row) => row.name,
  },
  {
    key: "roles",
    label: "Role",
    sortValue: (row) => row.roles.map((role) => codeLabel(role.relationship)).join(", "),
    render: (row) => (
      <span className="chips">
        {row.roles.map((role) => (
          <span key={role.linkId}>
            {codeLabel(role.relationship)}
            {role.isPrimary ? <Pill tone="blue">Primary</Pill> : null}
            {role.isPoc ? <Pill tone="grey">Point of contact</Pill> : null}
          </span>
        ))}
      </span>
    ),
  },
  { key: "contactType", label: "Type", render: (row) => (row.contactType ? humanizeEnum(row.contactType) : "—") },
  { key: "email", label: "Email", render: (row) => <ContactValueLink kind="email" value={row.email} /> },
  { key: "phone", label: "Phone", render: (row) => <ContactValueLink kind="phone" value={row.phone} /> },
];

// Contacts linked to the company: one row per person with their role or roles here, primary email and phone, and an Unlink
// control on each row (it asks first). Link contact is the labelled button above the table.
export function ContactsTab({ companyId, view }: ContactsTabProps) {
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
  const rows = groupContactLinks(view.contacts);
  return (
    <Card title="Contact details" subtitle="People linked to this company" actions={<LinkContactButton companyId={companyId} canReadContacts />}>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.key}
        rowActions={(row) => <ContactRowActions companyId={companyId} row={row} />}
        emptyText="No contacts linked"
        emptyHint="Use Link contact to add the people who deal with this company."
      />
    </Card>
  );
}
