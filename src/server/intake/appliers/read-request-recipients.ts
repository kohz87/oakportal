export interface ProposedRecipient {
  contactId: string;
  /** The address the approver was shown. Null for a proposal made before addresses were kept (it is then refused). */
  email: string | null;
}

// The recipients written in a proposal's recipients field: the contactId and the email shown with it. Anything that is not
// an object with a contactId text is ignored; a missing or non-text email is null.
export function readRequestRecipients(value: unknown): ProposedRecipient[] {
  if (!Array.isArray(value)) return [];
  const result: ProposedRecipient[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const { contactId, email } = entry as Record<string, unknown>;
    if (typeof contactId === "string") result.push({ contactId, email: typeof email === "string" && email.trim() !== "" ? email.trim() : null });
  }
  return result;
}
