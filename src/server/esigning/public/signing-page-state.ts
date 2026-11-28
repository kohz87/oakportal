export type SigningPageState =
  | "voided"
  | "expired"
  | "declined"
  | "completed"
  | "signed"
  | "declined-by-you"
  | "waiting"
  | "consent"
  | "code"
  | "sign";

export interface SigningPageFacts {
  envelopeStatus: string;
  expiresAt: Date | null;
  now: Date;
  recipientStatus: string;
  myTurn: boolean;
  consented: boolean;
  requiresAccessCode: boolean;
  accessVerified: boolean;
}

// Which screen the signing page shows. Order matters: envelope-level outcomes win over the signer's own state.
export function signingPageState(f: SigningPageFacts): SigningPageState {
  if (f.envelopeStatus === "VOIDED") return "voided";
  // The signer who declined sees their own outcome; everyone else sees that the document was declined.
  if (f.envelopeStatus === "DECLINED") return f.recipientStatus === "DECLINED" ? "declined-by-you" : "declined";
  // A finished envelope stays finished: its expiry date only matters while signing is still open.
  if (f.envelopeStatus === "COMPLETED") return "completed";
  if (f.envelopeStatus === "EXPIRED" || (f.expiresAt !== null && f.expiresAt.getTime() <= f.now.getTime())) return "expired";
  if (f.recipientStatus === "DECLINED") return "declined-by-you";
  if (f.recipientStatus === "SIGNED") return "signed";
  if (!f.myTurn) return "waiting";
  // The code comes first: a forwarded link alone must not reach the consent step, which records the signer's address.
  if (f.requiresAccessCode && !f.accessVerified) return "code";
  if (!f.consented) return "consent";
  return "sign";
}
