import type { AccountType } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";

// The parent must exist, be live, and have the same type as the account.
export async function resolveParent(
  ctx: Ctx,
  accountType: AccountType,
  parentId: string,
): Promise<{ id: string }> {
  const parent = await getScopedDb(ctx).chartOfAccount.findFirst({
    where: { id: parentId, deletedAt: null },
    select: { id: true, accountType: true },
  });
  if (!parent) throw new ValidationError("The parent account was not found.", { parentId: ["Choose an existing account."] });
  if (parent.accountType !== accountType) {
    throw new ValidationError("A sub-account must have the same type as its parent.", {
      parentId: ["Choose a parent of the same type."],
    });
  }
  return { id: parent.id };
}
