export interface ProposedRecipient {
  contactId: string;
  email: string;
}

// The recipients written in a proposal's recipients field. Anything that is not { contactId, email } text is ignored.
export function readRequestRecipients(value: unknown): ProposedRecipient[] {
  if (!Array.isArray(value)) return [];
  const result: ProposedRecipient[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const { contactId, email } = entry as Record<string, unknown>;
    if (typeof contactId === "string" && typeof email === "string") result.push({ contactId, email });
  }
  return result;
}
