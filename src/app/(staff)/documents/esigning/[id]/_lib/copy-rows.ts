import type { EnvelopeView } from "./envelope-types";

export interface CopyRow {
  id: string;
  name: string;
  email: string;
}

// The CC people of an envelope, in the order they were added. They get copies and never sign, so they have no row in the
// signers table. Pure.
export function copyRows(envelope: EnvelopeView): CopyRow[] {
  return envelope.recipients
    .filter((recipient) => recipient.type === "CC")
    .map((recipient) => ({ id: recipient.id, name: recipient.name, email: recipient.email ?? "No email address" }));
}
