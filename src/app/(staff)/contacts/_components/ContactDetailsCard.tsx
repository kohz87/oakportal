import { Card, KeyValue, Pill, type KeyValuePair } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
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

// Profile of one contact: masked ID with reveal, nationality, contact details with add and remove.
export function ContactDetailsCard({ contactId, idNumberMasked, identificationType, nationality, details }: ContactDetailsCardProps) {
  const pairs: KeyValuePair[] = [
    [
      "ID",
      <RevealIdNumberButton
        key="id"
        contactId={contactId}
        maskedValue={idNumberMasked}
        typeLabel={identificationType ? humanizeEnum(identificationType) : undefined}
      />,
    ],
    ["Nationality", nationality ?? "—"],
  ];
  for (const detail of details) {
    pairs.push([
      DETAIL_TYPE_LABEL[detail.detailType] ?? "Detail",
      <span key={detail.id} className="contact-inline">
        {detail.value}
        {purposePills(detail).map((text) => (
          <Pill key={text} tone="grey">
            {text}
          </Pill>
        ))}
        <RemoveDetailButton contactId={contactId} detailId={detail.id} />
      </span>,
    ]);
  }
  return (
    <Card title="Details" actions={<AddContactDetailButton contactId={contactId} />}>
      <KeyValue pairs={pairs} />
    </Card>
  );
}
