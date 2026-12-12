// For each replaced model that holds a link token, access code or secret: the live columns a restore reads before it deletes
// anything, so the live state can be carried onto the backup's rows. "id" is always read.
export const CREDENTIAL_COLUMNS: Record<string, readonly string[]> = {
  ClientRequest: ["publicTokenHash", "status", "cancelledAt", "expiresAt"],
  FormDraft: ["draftTokenHash", "expiresAt"],
  ContactFormLink: ["tokenHash", "expiresAt", "unlinkedAt", "unlinkedById"],
  EsigningEnvelopeRecipient: [
    "accessTokenHash", "email", "status", "removedAt", "declinedAt", "declineReason", "sessionVersion",
    "accessCodeHash", "accessCodeExpiresAt", "accessCodeAttempts",
  ],
  // Not a credential: an envelope closed since the backup must not be reopened to a signing link (carry-signing-recipient).
  EsigningEnvelope: ["status", "expiresAt"],
  Connector: ["configEncrypted", "status"],
  ScoreTrigger: ["triggerUrl", "secretEncrypted", "enabled"],
};
