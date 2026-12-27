// Rows for the document pickers on step 1, loaded a page at a time.
export interface PickerDocument {
  id: string;
  name: string;
  companyId: string | null;
  companyName: string | null;
  detail: string;
  /** Why it cannot be added yet (a generated document that is not finalised); null when it can. */
  blockedReason: string | null;
}

export interface PickerCompany {
  id: string;
  name: string;
}

export interface PrefillSource {
  source: "VAULT" | "GENERATED";
  documentId: string;
  name: string;
  companyId: string | null;
  companyName: string | null;
}

/** The documents a link names (?doc= or ?generated=). */
export type PrefillRows = { vault: PickerDocument[]; generated: PickerDocument[] };

export interface DocumentPickers {
  companies: PickerCompany[];
  /** Addresses every new envelope starts with in CC (Setup › Workspace). */
  alwaysCc: string[];
  /** The person may change workspace settings, so the CC list offers "Always CC". */
  canSetAlwaysCc: boolean;
  /** SharePoint is switched on in the Microsoft 365 connector (a site is set and the filing switch is on). */
  sharePointOn: boolean;
  /** An AI connector is set up, so step 3 says what Auto-place sends to it. */
  aiOn?: boolean;
  /** Several AI connectors are switched on and none is the default, so none is used until one is made the default. */
  aiNeedsDefault?: boolean;
  /** The person may change connectors (Setup), so the note about choosing a default AI connector can send them there. */
  canSetUpConnectors?: boolean;
  /** The person using the wizard has an address a completion copy can be mailed to. */
  senderMailed: boolean;
  /** Email is not set up here: nothing is mailed, and the person sends each signer’s link. */
  mailOff?: boolean;
  /** Large files can go as download links: a public base URL is set (as the completion mail decides). */
  linksOn: boolean;
  /** The signed-in person, for "I'm signing this document" on the Signers step. */
  me?: { name: string; email: string } | null;
  /** The linked SharePoint folder (its path from the clients folder) of each company that has one, by company ID (empty while SharePoint is off). */
  linkedFolders: Record<string, string>;
  /** The person may create contacts, so the Signers step offers "Save to Contacts". */
  canSaveContact: boolean;
  /** They may edit contacts, so a signer's edit offers "Update the contact". */
  canUpdateContact: boolean;
  /** They may read contacts, so a signer's edit offers "Open contact". */
  canReadContacts: boolean;
  /** They may also edit officers, so an officer with no contact record can be saved and linked. */
  canLinkOfficer: boolean;
  /** They may edit companies, so the SharePoint tab offers "Link a folder". */
  canLinkFolder: boolean;
  /** They may create envelopes and read contacts, so step 2 shows the pinned signers and the Pin buttons. */
  canPinSigners: boolean;
}
