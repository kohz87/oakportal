export interface ProposedRecipient {
  contactId: string;
}

// The recipients written in a proposal's recipients field: only the contactId of each entry is read. Anything that is not an
// object with a contactId text is ignored. (Names and emails are never stored; they are looked up when needed.)
export function readRequestRecipients(value: unknown): ProposedRecipient[] {
  if (!Array.isArray(value)) return [];
  const result: ProposedRecipient[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const { contactId } = entry as Record<string, unknown>;
    if (typeof contactId === "string") result.push({ contactId });
  }
  return result;
}
