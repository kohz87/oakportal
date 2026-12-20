// What the confirmation page shows of a receipt: the reference, the download link and the email button (each only when its actions are on),
// and the token that the email button posts back. Never an email address.
export interface ReceiptView {
  reference: string;
  /** The PDF download address, or null when the actions are off. */
  downloadHref: string | null;
  /** Whether "Email me a copy" can be offered (actions on, a valid stored address, and a public address to link to). */
  canEmail: boolean;
  token: string;
}
