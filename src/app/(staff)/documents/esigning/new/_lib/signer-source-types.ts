import type { GroupLetter } from "./wizard-types";

// A person the signer picker can add: an officer of the company, or someone from Contacts.
export interface SignerSource {
  key: string;
  name: string;
  role: string;
  email: string;
  address: string;
  contactId: string | null;
  officerId: string | null;
  /** The posts of someone who holds several, in officer order, as one line; role is the first of them. */
  posts?: string;
  /** Every officer record of this person. */
  officerIds?: string[];
  /** The person has a contact, but one of their officer records is not linked to it yet. */
  hasUnlinkedPost?: boolean;
  /** An officer record that is a company, so it is never saved to Contacts as a person. */
  isCompany?: boolean;
  /** The officer's contact cannot be read here (no permission, or it is archived), so no email comes with it and nothing can be saved. */
  contactUnavailable?: boolean;
  /** False where "Save to Contacts" starts unticked: an office often held by a firm, with no ID type to tell. */
  saveByDefault?: boolean;
  group?: GroupLetter;
}

export interface SignerSources {
  officers: SignerSource[];
  contacts: SignerSource[];
}
