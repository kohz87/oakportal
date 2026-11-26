import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { deleteMappingSchema } from "./schemas";

export async function deleteMapping(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { mappingId } = parseOrThrow(deleteMappingSchema, input);
  await requirePermission(ctx, "coa", "delete");
  assertPersonWrite(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.chartOfAccountsMapping.findFirst({ where: { id: mappingId } });
    if (!before) throw new NotFoundError("Mapping not found.");
    await tx.chartOfAccountsMapping.delete({ where: { id: mappingId } });
    await writeAudit(tx, ctx, {
      action: "ACCOUNT_MAPPING_DELETED",
      resource: "coa",
      resourceId: mappingId,
      summary: "Removed " + before.provider + " mapping",
      before: { accountId: before.accountId, companyId: before.companyId, provider: before.provider, externalCode: before.externalCode },
    });
    return { id: mappingId };
  });
}
