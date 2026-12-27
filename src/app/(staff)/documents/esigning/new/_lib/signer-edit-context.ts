import type { ReactNode } from "react";
import type { SignerSource } from "./signer-source-types";

// What the signer edit form needs from the step: the company, the officer list row for the signer, what the staff member may do, and the
// contacts of the other signers. onSaved runs when a contact changed, so the officers and pins are reloaded.
export interface SignerEditContext {
  companyId: string | null;
  /** The signed-in person's own email: their signer is never saved to Contacts as a new contact. */
  myEmail: string;
  /** The officer-list row for this signer. */
  person: SignerSource | null;
  /** The officers are still loading. */
  loading: boolean;
  /** They could not be read. */
  listFailed: boolean;
  canSaveContact: boolean;
  canUpdateContact: boolean;
  canLinkOfficer: boolean;
  canReadContacts: boolean;
  /** The contact ids of the other signers. */
  signerContactIds: string[];
  /** Asks whether this signer and another entry of the name are one person, where the company's record leaves it open. */
  askSame?: ReactNode;
  /** A contact changed: reload the officers and the pinned signers. */
  onSaved: () => void;
}
