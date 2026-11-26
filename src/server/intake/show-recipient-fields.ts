import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listRequestContacts } from "@/server/requests/list-request-contacts";
import { DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./appliers/field-keys";
import { readRequestRecipients } from "./appliers/read-request-recipients";

// A proposal's recipients field holds contact ids only. When the item is shown, a viewer with contacts:read sees each person's
// current name and email; anyone else sees only how many people it is. Other fields pass through unchanged.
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
    const ids = readRequestRecipients(field.incomingValue).map((entry) => entry.contactId);
    if (!canSee) return { ...field, incomingValue: ids.length === 1 ? "1 primary contact" : ids.length + " primary contacts" };
    const shown = live.filter((contact) => ids.includes(contact.contactId)).map(({ name, email }) => ({ name, email }));
    return { ...field, incomingValue: shown };
  });
}
