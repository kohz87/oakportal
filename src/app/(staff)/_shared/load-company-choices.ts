import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listCompanyOptions, type CompanyChoice } from "@/server/companies/list-company-options";

// The companies a picker starts with: those already chosen (so their names show) plus the first few by name. Typing finds
// the rest through searchCompanyOptionsAction. Null when the person may not read companies, so the picker is left out.
export async function loadCompanyChoices(ctx: Ctx, includeIds: readonly (string | null | undefined)[] = []): Promise<CompanyChoice[] | null> {
  try {
    return await listCompanyOptions(ctx, { includeIds: includeIds.filter((id): id is string => Boolean(id)) });
  } catch (err) {
    if (err instanceof PermissionError) return null;
    throw err;
  }
}
