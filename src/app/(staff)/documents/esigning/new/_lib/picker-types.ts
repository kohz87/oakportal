// Rows for the document pickers on step 1. Loaded once by the page, then filtered in the browser.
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

export interface DocumentPickers {
  vault: PickerDocument[];
  generated: PickerDocument[];
  companies: PickerCompany[];
  /** Addresses every new envelope starts with in CC (Setup › Workspace). */
  alwaysCc: string[];
  /** SharePoint is switched on in the Microsoft 365 connector (a site is set and the filing switch is on). */
  sharePointOn: boolean;
  /** The person using the wizard has an address a completion copy can be mailed to. */
  senderMailed: boolean;
  /** The signed-in person, for "I'm signing this document" on the Signers step. */
  me?: { name: string; email: string } | null;
  /** The linked SharePoint folder name of each company that has one, by company ID (empty while SharePoint is off). */
  linkedFolders: Record<string, string>;
  /** The person may create contacts, so the Signers step offers "Save to Contacts". */
  canSaveContact: boolean;
  /** They may also edit officers, so an officer with no contact record can be saved and linked. */
  canLinkOfficer: boolean;
  /** They may edit companies, so the SharePoint tab offers "Link a folder". */
  canLinkFolder: boolean;
  /** They may create envelopes and read contacts, so step 2 shows the pinned signers and the Pin buttons. */
  canPinSigners: boolean;
}
