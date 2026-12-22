import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { countAuditForResource } from "./count-audit-for-resource";
import { listAuditForContactSchema } from "./schemas";

// How many history rows a contact has (all pages): countAuditForResource for resource "contacts".
export async function countAuditForContact(ctx: Ctx, input: { contactId: string }): Promise<number> {
  const data = parseOrThrow(listAuditForContactSchema.pick({ contactId: true }), input);
  return countAuditForResource(ctx, { resource: "contacts", resourceId: data.contactId });
}
