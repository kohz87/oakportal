import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listCompanies } from "@/server/companies/list-companies";

// Companies to link a contact to. Null when the person may not read companies, so the link form is hidden.
export async function loadCompanyOptions(ctx: Ctx): Promise<{ value: string; label: string }[] | null> {
  try {
    const { rows } = await listCompanies(ctx, { limit: 500 });
    return rows.map((row) => ({ value: row.id, label: row.name }));
  } catch (err) {
    if (err instanceof PermissionError) return null;
    throw err;
  }
}
