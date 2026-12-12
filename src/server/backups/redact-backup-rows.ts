import { isRecord } from "@/lib/db/is-record";

// Columns a workspace backup blanks before it writes a row, per model. Clear tokens are never stored
// (only SHA-256 hashes, which are kept because they are the lookup keys), so the redacted columns are the
// AES-256-GCM copies that let staff copy a link again, and the outbox message bodies and attachment lists (file names may be private).
// null for a nullable column, "" for a required one.
export const REDACTED_COLUMNS: Record<string, Record<string, null | "">> = {
  OutboxEmail: { textBody: "", htmlBody: null, attachments: null },
  ClientRequest: { publicTokenEncrypted: null },
  EsigningEnvelopeRecipient: { accessTokenEncrypted: null },
  FormDraft: { draftTokenEncrypted: "" },
  ContactFormLink: { tokenEncrypted: "" },
};

// Returns copies of the rows with the redacted columns blanked. A column the row does not have is not added.
// Rows of a model with nothing to redact are returned as they are.
export function redactBackupRows(model: string, rows: unknown[]): unknown[] {
  const columns = REDACTED_COLUMNS[model];
  if (!columns) return rows;
  return rows.map((row) => {
    if (!isRecord(row)) return row;
    const copy: Record<string, unknown> = { ...row };
    for (const column of Object.keys(columns)) {
      if (column in row) copy[column] = columns[column];
    }
    return copy;
  });
}
