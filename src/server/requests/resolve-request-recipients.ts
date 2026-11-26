import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { listRequestContacts, type RequestContact } from "./list-request-contacts";

// The chosen people, each with the address the link goes to. Only people linked to this company with an email count.
// Two people sharing one address receive the link once.
export async function resolveRequestRecipients(
  ctx: Ctx,
  companyId: string,
  contactIds: readonly string[],
): Promise<RequestContact[]> {
  const available = await listRequestContacts(ctx, companyId);
  const chosen: RequestContact[] = [];
  const emails = new Set<string>();
  for (const contactId of contactIds) {
    const found = available.find((contact) => contact.contactId === contactId);
    if (!found) {
      throw new ValidationError("Pick people who are linked to this client and have an email address.", {
        recipientContactIds: ["Choose someone from this client's contacts."],
      });
    }
    if (emails.has(found.email)) continue;
    emails.add(found.email);
    chosen.push(found);
  }
  return chosen;
}
