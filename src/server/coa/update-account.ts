import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { assertUniqueAccountCode } from "./assert-unique-account-code";
import { loadParentMap } from "./load-parent-map";
import { resolveParent } from "./resolve-parent";
import { updateAccountSchema } from "./schemas";
import { toAccountDto, type AccountDto } from "./to-account-dto";
import { wouldCreateCycle } from "./would-create-cycle";

// Changes an account. System accounts keep their code, type and parent; they can be renamed or made inactive.
export async function updateAccount(ctx: Ctx, input: unknown): Promise<AccountDto> {
  const { accountId, ...patch } = parseOrThrow(updateAccountSchema, input);
  await requirePermission(ctx, "coa", "update");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const before = await scoped.chartOfAccount.findFirst({ where: { id: accountId, deletedAt: null } });
  if (!before) throw new NotFoundError("Account not found.");
  const nextType = patch.accountType ?? before.accountType;
  if (before.isSystem) {
    if (patch.code !== undefined && patch.code !== before.code) throw new ValidationError("System accounts keep their code.");
    if (patch.accountType !== undefined && patch.accountType !== before.accountType) {
      throw new ValidationError("System accounts keep their type.");
    }
    if (patch.parentId !== undefined && patch.parentId !== before.parentId) {
      throw new ValidationError("System accounts keep their parent.");
    }
  }
  if (patch.code !== undefined && patch.code !== before.code) await assertUniqueAccountCode(ctx, patch.code, accountId);
  if (patch.parentId) {
    if (patch.parentId === accountId) throw new ValidationError("An account cannot be its own parent.");
    await resolveParent(ctx, nextType, patch.parentId);
    const parentOf = await loadParentMap(ctx);
    if (wouldCreateCycle(accountId, patch.parentId, parentOf)) {
      throw new ValidationError("An account cannot sit under one of its own sub-accounts.");
    }
  }
  if (patch.accountType !== undefined && patch.accountType !== before.accountType) {
    const children = await scoped.chartOfAccount.count({ where: { parentId: accountId, deletedAt: null } });
    if (children > 0) throw new ValidationError("Move or change the sub-accounts before changing this type.");
  }
  try {
    return await scoped.$transaction(async (tx) => {
      const row = await tx.chartOfAccount.update({
        where: { id: accountId },
        data: {
          ...(patch.code !== undefined ? { code: patch.code } : {}),
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.accountType !== undefined ? { accountType: patch.accountType } : {}),
          ...(patch.parentId !== undefined ? { parentId: patch.parentId } : {}),
          ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
          ...(patch.isHeader !== undefined ? { isHeader: patch.isHeader } : {}),
          ...(patch.isTaxApplicable !== undefined ? { isTaxApplicable: patch.isTaxApplicable } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
        },
      });
      await writeAudit(tx, ctx, {
        action: "ACCOUNT_UPDATED",
        resource: "coa",
        resourceId: accountId,
        summary: "Updated account " + row.code + " " + row.name,
        before: { code: before.code, name: before.name, accountType: before.accountType, status: before.status },
        after: { code: row.code, name: row.name, accountType: row.accountType, status: row.status },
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
