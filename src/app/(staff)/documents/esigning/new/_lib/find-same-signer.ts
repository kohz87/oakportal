import type { WizardSigner } from "./wizard-types";

// The signer already in the list for this person: same contact first, then one of the same officer records, then same email, then same name.
// Empty emails never match, and a name alone settles it only when one of the two has neither a contact nor an email (two people can share a
// name). When the person's officer records are known, a signer added from another officer record is someone else.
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
  const name = input.name.trim().toLowerCase();
  if (name === "") return null;
  const nameOnly = (person: { contactId: string | null; email: string }) => person.contactId === null && person.email.trim() === "";
  // A signer from an officer record not in this person's list is another person with the same name.
  const another = (signer: WizardSigner) => officerIds !== undefined && signer.officerId !== null && !officerIds.includes(signer.officerId);
  return signers.find((signer) => signer.name.trim().toLowerCase() === name && !another(signer) && (nameOnly(input) || nameOnly(signer))) ?? null;
}
