import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listAuditForResource } from "./list-audit-for-resource";
import { listAuditForCompanySchema } from "./schemas";

export type ListAuditForCompanyInput = z.input<typeof listAuditForCompanySchema>;

// Company history: listAuditForResource for resource "companies".
export async function listAuditForCompany(ctx: Ctx, input: ListAuditForCompanyInput) {
  const data = parseOrThrow(listAuditForCompanySchema, input);
  return listAuditForResource(ctx, {
    resource: "companies",
    resourceId: data.companyId,
    kind: data.kind,
    limit: data.limit,
  });
}
