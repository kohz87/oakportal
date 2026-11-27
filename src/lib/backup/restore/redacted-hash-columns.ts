// For each model with a redacted link copy, the SHA-256 lookup column that goes with it. A live copy may be kept only when the
// backup row carries the same hash, because the copy is the clear token that hash was made from. OutboxEmail has no hash.
export const REDACTED_HASH_COLUMNS: Record<string, string | null> = {
  OutboxEmail: null,
  ClientRequest: "publicTokenHash",
  EsigningEnvelopeRecipient: "accessTokenHash",
  FormDraft: "draftTokenHash",
  ContactFormLink: "tokenHash",
};
