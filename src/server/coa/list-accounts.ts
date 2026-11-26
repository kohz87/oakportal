import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { toAccountDto, type AccountDto } from "./to-account-dto";

// Every account that has not been deleted, in code order. The page groups and nests them.
export async function listAccounts(ctx: Ctx): Promise<AccountDto[]> {
  await requirePermission(ctx, "coa", "read");
  const rows = await getScopedDb(ctx).chartOfAccount.findMany({
    where: { deletedAt: null },
    orderBy: [{ code: "asc" }],
  });
  return rows.map(toAccountDto);
}
