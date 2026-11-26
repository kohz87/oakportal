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
  group?: GroupLetter;
}

export interface SignerSources {
  officers: SignerSource[];
  contacts: SignerSource[];
}
