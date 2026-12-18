import { Card, type KeyValuePair } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { AddContactDetailButton } from "./AddContactDetailButton";
import { ContactDetailRows, type ContactDetailRowData } from "./ContactDetailRows";
import { purposePills } from "./purpose-pills";
import { RemoveDetailButton } from "./RemoveDetailButton";
import { RevealIdNumberButton } from "./RevealIdNumberButton";

export interface ContactDetailRowView extends ContactDetailRowData {
  purposes?: readonly string[];
}

export interface ContactDetailsCardProps {
  contactId: string;
  /** The person may update contacts. */
  canEdit?: boolean;
  /** A corporate contact shows "Country of incorporation" and "UEN or registration number" in place of the personal labels. */
  corporate?: boolean;
  idNumberMasked: string | null;
  identificationType: string | null;
  nationality: string | null;
  details: readonly ContactDetailRowView[];
  /** The names of the companies details are tied to; empty without companies read. */
  detailCompanies?: readonly { id: string; name: string }[];
  /** Companies Add detail offers for an email or phone, linked ones first; null without companies read. */
  companyOptions?: readonly { value: string; label: string }[] | null;
}

// Profile of one contact: masked ID with reveal, nationality, general contact details and those for each company; Add detail and the Remove… menu are in the card header.
export function ContactDetailsCard({ contactId, canEdit, corporate = false, idNumberMasked, identificationType, nationality, details, detailCompanies = [], companyOptions = null }: ContactDetailsCardProps) {
  const pairs: KeyValuePair[] = [
    [
      corporate ? "UEN or registration number" : "ID number",
      <RevealIdNumberButton
        key="id"
        contactId={contactId}
        maskedValue={idNumberMasked}
        typeLabel={identificationType ? humanizeEnum(identificationType) : undefined}
      />,
    ],
    [corporate ? "Country of incorporation" : "Nationality", nationality || "Not recorded"],
  ];
  return (
    <Card
      title="Details"
      actions={
        <AddContactDetailButton contactId={contactId} companyOptions={companyOptions}>
          {details.map((detail) => {
            const purposes = purposePills(detail);
            const company = detail.companyId ? (detailCompanies.find((item) => item.id === detail.companyId)?.name ?? "Company") : null;
            const notes = [...(company ? [company] : []), ...purposes];
            return (
              <RemoveDetailButton
                key={detail.id}
                contactId={contactId}
                detailId={detail.id}
                label={detail.value + (notes.length > 0 ? " (" + notes.join(", ") + ")" : "")}
              />
            );
          })}
        </AddContactDetailButton>
      }
    >
      <ContactDetailRows contactId={contactId} canEdit={canEdit} details={details} companies={detailCompanies} leading={pairs} />
    </Card>
  );
}
