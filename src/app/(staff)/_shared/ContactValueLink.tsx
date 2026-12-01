import { formatPhone } from "@/lib/contacts/format-phone";
import { telHref } from "@/lib/contacts/tel-href";

export interface ContactValueLinkProps {
  kind: "email" | "phone";
  value: string | null | undefined;
}

// An email or phone number as a link that opens the mail or phone app. A phone number is shown in the one house format.
// A blank value shows a dash.
export function ContactValueLink({ kind, value }: ContactValueLinkProps) {
  const text = (value ?? "").trim();
  if (!text) return <>—</>;
  if (kind === "email") return <a href={"mailto:" + text} style={{ overflowWrap: "anywhere" }}>{text}</a>;
  const shown = formatPhone(text);
  const href = telHref(text);
  return href ? <a href={href}>{shown}</a> : <>{shown}</>;
}
