import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyExists } from "./assert-company-exists";
import { assertPersonWrite } from "./assert-person-write";
import { createMappingSchema } from "./schemas";
import { toMappingDto, type MappingDto } from "./to-mapping-dto";

// Links an account to its code in one accounting system, for one company. One mapping per account, company and provider.
export async function createMapping(ctx: Ctx, input: unknown): Promise<MappingDto> {
  const data = parseOrThrow(createMappingSchema, input);
  await requirePermission(ctx, "coa", "create");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const account = await scoped.chartOfAccount.findFirst({ where: { id: data.accountId, deletedAt: null }, select: { id: true } });
  if (!account) throw new ValidationError("The account was not found.", { accountId: ["Choose an existing account."] });
  await assertCompanyExists(ctx, data.companyId);
  try {
    return await scoped.$transaction(async (tx) => {
      const row = await tx.chartOfAccountsMapping.create({
        data: {
          workspaceId: ctx.workspaceId,
          accountId: data.accountId,
          companyId: data.companyId,
          provider: data.provider,
          externalCode: data.externalCode ?? null,
          externalName: data.externalName ?? null,
          createdById: ctx.userId,
        },
      });
      await writeAudit(tx, ctx, {
        action: "ACCOUNT_MAPPING_CREATED",
        resource: "coa",
        resourceId: row.id,
        summary: "Mapped account to " + data.provider + " code " + (data.externalCode ?? "(none)"),
        after: { accountId: row.accountId, companyId: row.companyId, provider: row.provider, externalCode: row.externalCode },
      });
      return toMappingDto(row);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("This account is already mapped for this company and system.");
    }
    throw err;
  }
}
