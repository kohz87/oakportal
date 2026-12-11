import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildContactWhere } from "./build-contact-where";
import { listContactsSchema } from "./schemas";

// How many live contacts match the same search, type and company as listContacts (the total for the pager).
export async function countListedContacts(ctx: Ctx, input: unknown, options: { matchIdNumber?: boolean } = {}): Promise<number> {
  await requirePermission(ctx, "contacts", "read");
  const { search, contactType, companyId } = parseOrThrow(listContactsSchema, input);
  return getScopedDb(ctx).contact.count({ where: await buildContactWhere(ctx, { search, contactType, companyId }, options) });
}
