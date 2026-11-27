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
  if (f.envelopeStatus === "EXPIRED" || (f.expiresAt !== null && f.expiresAt.getTime() <= f.now.getTime())) return "expired";
  if (f.envelopeStatus === "COMPLETED") return "completed";
  if (f.recipientStatus === "DECLINED") return "declined-by-you";
  if (f.recipientStatus === "SIGNED") return "signed";
  if (!f.myTurn) return "waiting";
  if (!f.consented) return "consent";
  if (f.requiresAccessCode && !f.accessVerified) return "code";
  return "sign";
}
