import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { updateMappingSchema } from "./schemas";
import { toMappingDto, type MappingDto } from "./to-mapping-dto";

// Changes the external code or name of a mapping. The account, company and system stay fixed.
export async function updateMapping(ctx: Ctx, input: unknown): Promise<MappingDto> {
  const { mappingId, externalCode, externalName } = parseOrThrow(updateMappingSchema, input);
  await requirePermission(ctx, "coa", "update");
  assertPersonWrite(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.chartOfAccountsMapping.findFirst({ where: { id: mappingId } });
    if (!before) throw new NotFoundError("Mapping not found.");
    const row = await tx.chartOfAccountsMapping.update({
      where: { id: mappingId },
      data: {
        ...(externalCode !== undefined ? { externalCode } : {}),
        ...(externalName !== undefined ? { externalName } : {}),
      },
    });
    await writeAudit(tx, ctx, {
      action: "ACCOUNT_MAPPING_UPDATED",
      resource: "coa",
      resourceId: mappingId,
      summary: "Changed " + row.provider + " mapping",
      before: { externalCode: before.externalCode, externalName: before.externalName },
      after: { externalCode: row.externalCode, externalName: row.externalName },
    });
    return toMappingDto(row);
  });
}
