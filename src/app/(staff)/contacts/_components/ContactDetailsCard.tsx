import { Card, KeyValue, type KeyValuePair } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { ContactValueLink } from "../../_shared/ContactValueLink";
import { AddContactDetailButton } from "./AddContactDetailButton";
import { purposePills } from "./purpose-pills";
import { RemoveDetailButton } from "./RemoveDetailButton";
import { RevealIdNumberButton } from "./RevealIdNumberButton";

export interface ContactDetailRowView {
  id: string;
  detailType: string;
  value: string;
  label: string | null;
  purposes?: readonly string[];
}

export interface ContactDetailsCardProps {
  contactId: string;
  /** A corporate contact shows "Country of incorporation" and "UEN or registration number" in place of the personal labels. */
  corporate?: boolean;
  idNumberMasked: string | null;
  identificationType: string | null;
  nationality: string | null;
  details: readonly ContactDetailRowView[];
}

const DETAIL_TYPE_LABEL: Record<string, string> = {
  EMAIL: "Email",
  PHONE: "Phone",
  WEBSITE: "Website",
  OTHER: "Other",
};

// Profile of one contact: masked ID with reveal, nationality and contact details; Add detail and the Remove… menu are in the card header.
export function ContactDetailsCard({ contactId, corporate = false, idNumberMasked, identificationType, nationality, details }: ContactDetailsCardProps) {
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
  for (const detail of details) {
    pairs.push([
      DETAIL_TYPE_LABEL[detail.detailType] ?? "Detail",
      detail.detailType === "EMAIL" ? <ContactValueLink key={detail.id} kind="email" value={detail.value} /> : detail.detailType === "PHONE" ? <ContactValueLink key={detail.id} kind="phone" value={detail.value} /> : detail.value,
    ]);
  }
  return (
    <Card
      title="Details"
      actions={
        <AddContactDetailButton contactId={contactId}>
          {details.map((detail) => {
            const purposes = purposePills(detail);
            return (
              <RemoveDetailButton
                key={detail.id}
                contactId={contactId}
                detailId={detail.id}
                label={detail.value + (purposes.length > 0 ? " (" + purposes.join(", ") + ")" : "")}
              />
            );
          })}
        </AddContactDetailButton>
      }
    >
      <KeyValue pairs={pairs} />
    </Card>
  );
}
