import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyExists } from "./assert-company-exists";
import { assertPersonWrite } from "./assert-person-write";
import { assertUniqueAccountCode } from "./assert-unique-account-code";
import { resolveParent } from "./resolve-parent";
import { createAccountSchema } from "./schemas";
import { toAccountDto, type AccountDto } from "./to-account-dto";

// Adds an account. A code is used once in the whole chart, for all-company and single-company accounts alike.
export async function createAccount(ctx: Ctx, input: unknown): Promise<AccountDto> {
  const data = parseOrThrow(createAccountSchema, input);
  await requirePermission(ctx, "coa", "create");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const companyId = data.companyId ?? null;
  const parentId = data.parentId ?? null;
  await assertUniqueAccountCode(ctx, data.code);
  if (companyId) await assertCompanyExists(ctx, companyId);
  if (parentId) await resolveParent(ctx, data.accountType, parentId);
  try {
    return await scoped.$transaction(async (tx) => {
      const row = await tx.chartOfAccount.create({
        data: {
          workspaceId: ctx.workspaceId,
          companyId,
          code: data.code,
          name: data.name,
          description: data.description ?? null,
          accountType: data.accountType,
          parentId,
          sortOrder: data.sortOrder ?? 0,
          isHeader: data.isHeader ?? false,
          isTaxApplicable: data.isTaxApplicable ?? true,
          isSystem: false,
          createdById: ctx.userId,
        },
      });
      await writeAudit(tx, ctx, {
        action: "ACCOUNT_CREATED",
        resource: "coa",
        resourceId: row.id,
        summary: "Added account " + row.code + " " + row.name,
        after: { code: row.code, name: row.name, accountType: row.accountType, companyId: row.companyId },
      });
      return toAccountDto(row);
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("An account with this code already exists here. Choose another code.", { code: ["An account with this code already exists here. Choose another code."] });
    }
    throw err;
  }
}
