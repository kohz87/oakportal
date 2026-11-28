"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { PermissionError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { listCompanyOptions, type CompanyChoice } from "@/server/companies/list-company-options";

// Type-ahead for the shared company picker: up to 20 companies matching the typed text. Anyone without companies:read gets
// an empty list; the action never throws at the page. Anything other than a permission refusal is logged first.
export async function searchCompanyOptionsAction(search: string): Promise<CompanyChoice[]> {
  try {
    const ctx = await requireCtx();
    return await listCompanyOptions(ctx, { search: typeof search === "string" ? search : "" });
  } catch (err) {
    if (!(err instanceof PermissionError)) logUnexpectedError("searchCompanyOptionsAction failed", err);
    return [];
  }
}
