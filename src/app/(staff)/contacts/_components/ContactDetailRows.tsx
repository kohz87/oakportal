import { KeyValue, Pill, type KeyValuePair } from "@/components/ui";
import { mainContactDetail } from "@/lib/contacts/main-contact-detail";
import { ContactDetailValue } from "./ContactDetailValue";
import { EditContactDetailButton } from "./EditContactDetailButton";

export interface ContactDetailRowData {
  id: string;
  detailType: string;
  value: string;
  label: string | null;
  isPrimary?: boolean;
  companyId?: string | null;
}

export interface ContactDetailRowsProps {
  contactId: string;
  /** The person may update contacts, so each detail has an Edit button. */
  canEdit?: boolean;
  details: readonly ContactDetailRowData[];
  /** The companies the details are tied to, for their headings. */
  companies: readonly { id: string; name: string }[];
  /** Rows shown before the general details, such as the ID number and nationality. */
  leading: readonly KeyValuePair[];
}

const TYPE_LABEL: Record<string, string> = { EMAIL: "Email", PHONE: "Phone", WEBSITE: "Website", OTHER: "Other" };

// The Contact details rows: leading rows and the general details first (Main marked once per email and phone), then one block per company
// with the details tied to it. An Edit button on every detail row for someone who may edit.
export function ContactDetailRows({ contactId, canEdit = true, details, companies, leading }: ContactDetailRowsProps) {
  const mainEmail = mainContactDetail(details, "EMAIL");
  const mainPhone = mainContactDetail(details, "PHONE");
  const rowPair = (detail: ContactDetailRowData, isMain: boolean): KeyValuePair => [
    TYPE_LABEL[detail.detailType] ?? "Detail",
    <span className="row-center" key={detail.id}>
      <ContactDetailValue detailType={detail.detailType} value={detail.value} />
      {isMain ? <Pill tone="grey">Main</Pill> : null}
      {canEdit ? <EditContactDetailButton contactId={contactId} detail={detail} /> : null}
    </span>,
  ];
  const general = details.filter((detail) => !detail.companyId);
  const generalPairs = general.map((detail) => rowPair(detail, detail.id === mainEmail?.id || detail.id === mainPhone?.id));
  const tied = new Map<string, ContactDetailRowData[]>();
  for (const detail of details) {
    if (detail.companyId) tied.set(detail.companyId, [...(tied.get(detail.companyId) ?? []), detail]);
  }
  const groups = [...tied.entries()]
    .map(([companyId, rows]) => ({ companyId, name: companies.find((company) => company.id === companyId)?.name ?? "Company", rows }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <KeyValue pairs={[...leading, ...generalPairs]} />
      {groups.map((group) => (
        <div key={group.companyId}>
          <h3 className="kv-group">{group.name}</h3>
          <KeyValue pairs={group.rows.map((detail) => rowPair(detail, false))} />
        </div>
      ))}
    </>
  );
}
