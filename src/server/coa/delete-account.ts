import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { deleteAccountSchema } from "./schemas";

// Soft-deletes an account. System accounts cannot be deleted (make them inactive instead), and an account with
// live sub-accounts must have them moved or deleted first.
export async function deleteAccount(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { accountId } = parseOrThrow(deleteAccountSchema, input);
  await requirePermission(ctx, "coa", "delete");
  assertPersonWrite(ctx);
  const scoped = getScopedDb(ctx);
  const before = await scoped.chartOfAccount.findFirst({ where: { id: accountId, deletedAt: null } });
  if (!before) throw new NotFoundError("Account not found.");
  if (before.isSystem) throw new ValidationError("System accounts cannot be deleted. Make the account inactive instead.");
  const children = await scoped.chartOfAccount.count({ where: { parentId: accountId, deletedAt: null } });
  if (children > 0) throw new ValidationError("Move or delete the sub-accounts first.");
  return scoped.$transaction(async (tx) => {
    await tx.chartOfAccount.update({
      where: { id: accountId },
      data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await writeAudit(tx, ctx, {
      action: "ACCOUNT_DELETED",
      resource: "coa",
      resourceId: accountId,
      summary: "Deleted account " + before.code + " " + before.name,
      before: { code: before.code, name: before.name, accountType: before.accountType },
    });
    return { id: accountId };
  });
}
