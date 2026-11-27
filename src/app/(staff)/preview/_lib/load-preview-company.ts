import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { getCompany } from "@/server/companies/get-company";

// The company to preview, loaded by id so permission and workspace checks apply. A missing or malformed id gives null
// (the page says so); it never falls back to some other company.
export async function loadPreviewCompany(ctx: Ctx, companyId: string | undefined): Promise<{ id: string; name: string } | null> {
  if (!companyId) return null;
  try {
    const { company } = await getCompany(ctx, { companyId });
    return { id: company.id, name: company.name };
  } catch (err) {
    if (err instanceof NotFoundError || err instanceof ValidationError) return null;
    throw err;
  }
}
