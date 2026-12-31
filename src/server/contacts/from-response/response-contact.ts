// What a form response gives for a new contact. ID numbers are only ever here as their mask: the number itself is read again when the contact is made.
export interface ResponseContact {
  responseId: string;
  /** Who sent it, the form and the day, as the list shows them. */
  from: string;
  formTitle: string;
  submittedAt: string;
  contactType: "INDIVIDUAL" | "CORPORATE";
  fullName: string;
  nationality: string;
  identificationType: string;
  idNumberMasked: string;
  /** A UEN is no secret, so it stands in its box. */
  uen: string;
  email: string;
  phone: string;
  /** Saved with the contact though the page has no box for them. */
  extras: ResponseContactExtras;
  /** Answers the page has no such choice for, in words. */
  notTaken: string[];
}

export interface ResponseContactExtras {
  alias?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  /** "1990-12-31". */
  dateOfBirth?: string;
  fullAddress?: string;
}
