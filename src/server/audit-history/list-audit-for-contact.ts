import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listAuditForResource } from "./list-audit-for-resource";
import { listAuditForContactSchema } from "./schemas";

export type ListAuditForContactInput = z.input<typeof listAuditForContactSchema>;

// Contact history: listAuditForResource for resource "contacts".
export async function listAuditForContact(ctx: Ctx, input: ListAuditForContactInput) {
  const data = parseOrThrow(listAuditForContactSchema, input);
  return listAuditForResource(ctx, {
    resource: "contacts",
    resourceId: data.contactId,
    kind: data.kind,
    limit: data.limit,
    page: data.page,
    sort: data.sort,
  });
}
