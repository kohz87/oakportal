import Link from "next/link";

// The name of an officer or shareholder, which opens their contact. A person without a contact, or whose contact somebody may not see or has been removed, is plain text.
export function PersonNameLink({ name, contactId, openable }: { name: string; contactId: string | null; openable: readonly string[] }) {
  return contactId !== null && openable.includes(contactId) ? <Link href={"/contacts/" + contactId}>{name}</Link> : <b>{name}</b>;
}
