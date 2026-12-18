import { ContactValueLink } from "../../_shared/ContactValueLink";

export interface ContactDetailValueProps {
  detailType: string;
  value: string;
}

// One detail's value: a link for an email or phone, the text otherwise.
export function ContactDetailValue({ detailType, value }: ContactDetailValueProps) {
  if (detailType === "EMAIL") return <ContactValueLink kind="email" value={value} />;
  if (detailType === "PHONE") return <ContactValueLink kind="phone" value={value} />;
  return <>{value}</>;
}
