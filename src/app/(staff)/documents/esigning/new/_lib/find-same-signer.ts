import type { WizardSigner } from "./wizard-types";

// The signer already in the list for this person: same contact first, then one of the same officer records, then the same email, which only one signer of an envelope may have.
// Empty emails never match, and a name never does: two people can share one.
export function findSameSigner(
  signers: readonly WizardSigner[],
  input: { contactId: string | null; name: string; email: string; officerIds?: readonly string[] },
): WizardSigner | null {
  if (input.contactId !== null) {
    const byContact = signers.find((signer) => signer.contactId === input.contactId);
    if (byContact) return byContact;
  }
  const officerIds = input.officerIds;
  if (officerIds) {
    const byOfficer = signers.find((signer) => signer.officerId !== null && officerIds.includes(signer.officerId));
    if (byOfficer) return byOfficer;
  }
  const email = input.email.trim().toLowerCase();
  if (email !== "") {
    const byEmail = signers.find((signer) => signer.email.trim().toLowerCase() === email);
    if (byEmail) return byEmail;
  }
  return null;
}
