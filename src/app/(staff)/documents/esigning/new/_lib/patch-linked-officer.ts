import type { SignerSource } from "./signer-source-types";

// A person just linked to a contact, or just given an email there, shows it without the list being loaded again.
export function patchLinkedOfficer(officers: SignerSource[], added: SignerSource): SignerSource[] {
  if (added.contactId === null) return officers;
  return officers.map((officer) => {
    const same = officer.officerId === added.officerId;
    const takes = same && (officer.contactId === null || (officer.contactId === added.contactId && officer.email === ""));
    return takes ? { ...officer, contactId: added.contactId, email: added.email, hasUnlinkedPost: added.hasUnlinkedPost } : officer;
  });
}
