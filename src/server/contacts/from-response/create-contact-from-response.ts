import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { hasPermission } from "@/lib/permissions/has-permission";
import { linkResponseRecord } from "@/server/forms/responses/link-response-record";
import { createContact } from "../create-contact";
import { loadResponseContact } from "./load-response-contact";

// Makes a contact that was filled in from a form response, and links the response to it. What somebody typed on the page counts; the ID number of the response is taken when the box was left
// empty and it is still the same kind of contact, and what the page has no box for comes from the response too. linked is false when the contact is there but the link could not be made.
export async function createContactFromResponse(ctx: Ctx, responseId: string, input: Record<string, unknown>): Promise<{ id: string; linked: boolean }> {
  const found = await loadResponseContact(ctx, responseId);
  if (!found) throw new NotFoundError("This form submission is no longer there. Press Clear to add the contact without it.");
  if (found.linkedContactId) throw new ConflictError("This form submission is linked to a contact by now. Press Clear to add another contact.");
  const { contact, idNumber } = found;
  const same = input.contactType === contact.contactType;
  const taken = same && !input.idNumber && contact.idNumberMasked && idNumber ? { idNumber } : {};
  const { id } = await createContact(ctx, { ...(same ? contact.extras : {}), ...input, ...taken });
  if (!(await hasPermission(ctx, "forms", "update"))) return { id, linked: false };
  try {
    await linkResponseRecord(ctx, { submissionId: responseId, contactId: id });
    return { id, linked: true };
  } catch (err) {
    // The contact is saved; the page says that the link is not.
    logUnexpectedError("createContactFromResponse could not link the response", err);
    return { id, linked: false };
  }
}
