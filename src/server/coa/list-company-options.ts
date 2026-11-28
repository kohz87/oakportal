import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listCompanyOptions as listPickerCompanies } from "@/server/companies/list-company-options";

export type CompanyOption = { id: string; name: string };

// The companies a chart-of-accounts picker starts with: the first few by name (plus includeIds). The picker itself finds any
// other company by typing, so no company is out of reach. Empty for someone who may not read companies.
export async function listCompanyOptions(ctx: Ctx, includeIds: readonly string[] = []): Promise<CompanyOption[]> {
  await requirePermission(ctx, "coa", "read");
  try {
    const rows = await listPickerCompanies(ctx, { includeIds });
    return rows.map((row) => ({ id: row.value, name: row.label }));
  } catch (err) {
    if (err instanceof PermissionError) return [];
    throw err;
  }
}
