import { isSameName } from "@/lib/contacts/is-same-name";
import type { WizardField, WizardSigner } from "./wizard-types";

export type MergedSigners = { signers: WizardSigner[]; fields: WizardField[]; left: WizardSigner; at: number; fieldKeys: string[]; before: WizardSigner };

// The signers and fields once two entries of the company were said to be one person: the two signers of that name are one, who keeps the first one's place and signs for both, with both posts and the e-mail either has. Null when nothing is to be joined: not
// two of the name, one of them is another record, or each has another e-mail address, for then somebody has to say which is right.
export function mergeSameSigners(signers: readonly WizardSigner[], fields: readonly WizardField[], joined: { name: string; contactId: string; entryKeys: readonly string[] }): MergedSigners | null {
  const [first, second, third] = signers.filter((signer) => isSameName(signer.name, joined.name));
  if (!first || !second || third) return null;
  const isTheirs = ({ contactId, officerId }: WizardSigner) => (contactId === null || contactId === joined.contactId) && (officerId === null || joined.entryKeys.includes("officer:" + officerId));
  if (!isTheirs(first) || !isTheirs(second)) return null;
  const emails = new Set([first, second].map(({ email }) => email.trim().toLowerCase()).filter(Boolean));
  if (emails.size > 1) return null;
  const posts = [...new Set([first, second].flatMap(({ role }) => role.split(", ")))].filter((role) => role && role !== "Signer");
  const one = { ...first, role: posts.join(", ").slice(0, 120) || first.role, email: first.email.trim() || second.email, address: first.address || second.address, contactId: joined.contactId, officerId: first.officerId ?? second.officerId };
  return {
    signers: signers.filter(({ id }) => id !== second.id).map((signer) => (signer.id === first.id ? one : signer)),
    fields: fields.map((field) => (field.signerId === second.id ? { ...field, signerId: first.id } : field)),
    left: second,
    at: signers.indexOf(second),
    fieldKeys: fields.filter(({ signerId }) => signerId === second.id).map(({ key }) => key),
    before: first,
  };
}
