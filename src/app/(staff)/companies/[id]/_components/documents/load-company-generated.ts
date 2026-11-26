import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";

export type CompanyGeneratedRow = Awaited<ReturnType<typeof listGeneratedDocuments>>[number];

// The company's generated documents. Returns null when the person cannot read generated documents.
export async function loadCompanyGenerated(ctx: Ctx, companyId: string): Promise<CompanyGeneratedRow[] | null> {
  try {
    return await listGeneratedDocuments(ctx, { companyId });
  } catch (err) {
    if (err instanceof PermissionError) return null;
    throw err;
  }
}
