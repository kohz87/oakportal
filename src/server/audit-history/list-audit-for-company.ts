import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { listCompanyHistory } from "./list-company-history";
import { listAuditForCompanySchema } from "./schemas";

export type ListAuditForCompanyInput = z.input<typeof listAuditForCompanySchema>;

// The first page of a company's history (see listCompanyHistory), as plain rows.
export async function listAuditForCompany(ctx: Ctx, input: ListAuditForCompanyInput) {
  const { rows } = await listCompanyHistory(ctx, input);
  return rows;
}
