import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";

// Stores the Microsoft account id on a user at their first Microsoft sign-in, with an audit entry (the id itself is not written).
// The update only applies while no account id is stored, so two parallel first sign-ins by different accounts cannot both link; returns
// false then. When the other tab of the same person linked the same id first, that is the same account: true, with no second audit entry.
export async function linkMicrosoftAccount(tx: Prisma.TransactionClient, ctx: Ctx, user: { id: string; name: string }, oid: string): Promise<boolean> {
  const linked = await tx.user.updateMany({ where: { id: user.id, microsoftOid: null }, data: { microsoftOid: oid } });
  if (linked.count !== 1) return (await tx.user.count({ where: { id: user.id, microsoftOid: oid } })) === 1;
  await writeAudit(tx, ctx, {
    action: "MICROSOFT_ACCOUNT_LINKED",
    resource: "users",
    resourceId: user.id,
    summary: user.name + " linked a Microsoft account at first sign-in",
  });
  return true;
}
