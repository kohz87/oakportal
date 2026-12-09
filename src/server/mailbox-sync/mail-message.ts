// A message as the sync keeps it: only what the Communication row needs. Never a body, preview or attachment.
export interface MailMessage {
  internetMessageId: string;
  subject: string | null;
  /** Lower case. */
  from: string | null;
  /** To and Cc, lower case, all of them (matching uses every one; only the first MAX_RECIPIENTS are stored). */
  recipients: string[];
  sentAt: Date | null;
  webLink: string | null;
  conversationId: string | null;
}

interface GraphAddress {
  emailAddress?: { address?: string | null } | null;
}

// A message as one delta answer carries it (only the selected fields, or just id and @removed for a removed one).
export interface RawMailMessage {
  id?: string;
  "@removed"?: { reason?: string };
  internetMessageId?: string | null;
  subject?: string | null;
  from?: GraphAddress | null;
  toRecipients?: GraphAddress[] | null;
  ccRecipients?: GraphAddress[] | null;
  receivedDateTime?: string | null;
  sentDateTime?: string | null;
  webLink?: string | null;
  conversationId?: string | null;
}
