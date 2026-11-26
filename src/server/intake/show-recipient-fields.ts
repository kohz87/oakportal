import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import { DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./appliers/field-keys";
import { sameEmail } from "./appliers/same-email";
import { readRequestRecipients } from "./appliers/read-request-recipients";

// A proposal's recipients field holds each contact id and the email that was shown for it. A viewer with contacts:read sees the
// person's current name and that email (flagged when the contact's email has since changed, as it will then not be mailed);
// anyone else sees only how many people it is. Other fields pass through unchanged.
export async function showRecipientFields<T extends { fieldKey: string; incomingValue: unknown }>(
  ctx: Ctx,
  companyId: string | null,
  fields: T[],
): Promise<T[]> {
  if (!fields.some((field) => field.fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY)) return fields;
  const canSee = companyId !== null && (await hasPermission(ctx, "contacts", "read"));
  const live = canSee ? await listRequestContacts(ctx, companyId) : [];
  return fields.map((field) => {
    if (field.fieldKey !== DOCUMENT_REQUEST_RECIPIENTS_KEY) return field;
    const proposed = readRequestRecipients(field.incomingValue);
    if (!canSee) return { ...field, incomingValue: proposed.length === 1 ? "1 primary contact" : proposed.length + " primary contacts" };
    const shown = proposed.flatMap((entry) => {
      const contact = live.find((candidate) => candidate.contactId === entry.contactId);
      if (!contact) return [];
      const same = entry.email !== null && sameEmail(entry.email, contact.email);
      const email = entry.email === null ? "no address was recorded, it will not be sent" : same ? entry.email : entry.email + " (changed since this was proposed, it will not be sent)";
      return [{ name: contact.name, email }];
    });
    return { ...field, incomingValue: shown };
  });
}
