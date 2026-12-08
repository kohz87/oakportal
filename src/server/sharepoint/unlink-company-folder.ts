import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { companyFolderRefSchema } from "./schemas";

// Forgets which folder is the company's. The folder and its files in SharePoint are not touched. Filings already queued keep the folder they were queued for.
export async function unlinkCompanyFolder(ctx: Ctx, input: unknown): Promise<void> {
  const { companyId } = parseOrThrow(companyFolderRefSchema, input);
  await requirePermission(ctx, "companies", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.companySharePointFolder.findFirst({ where: { companyId } });
    if (!row) throw new NotFoundError("This company has no linked SharePoint folder.");
    const company = await tx.company.findFirst({ where: { id: companyId }, select: { name: true } });
    await tx.companySharePointFolder.delete({ where: { id: row.id } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_SHAREPOINT_FOLDER_UNLINKED",
      resource: "companies",
      resourceId: companyId,
      summary: "Unlinked the SharePoint folder " + row.folderName + " from " + (company?.name ?? "the company"),
      before: { folderName: row.folderName },
    });
  });
}
