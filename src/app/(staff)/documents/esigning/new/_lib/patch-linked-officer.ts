import type { SignerSource } from "./signer-source-types";

// An officer just linked to a contact shows it, and the email, without the list being loaded again.
export function patchLinkedOfficer(officers: SignerSource[], added: SignerSource): SignerSource[] {
  if (added.contactId === null) return officers;
  return officers.map((officer) =>
    officer.officerId === added.officerId && officer.contactId === null ? { ...officer, contactId: added.contactId, email: added.email } : officer,
  );
}
