import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Contacts for the contact picker of a document. Limited to 200 names, alphabetical.
export async function listVaultContactOptions(ctx: Ctx): Promise<{ id: string; fullName: string }[]> {
  await requirePermission(ctx, "vault", "read");
  return getScopedDb(ctx).contact.findMany({
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    take: 200,
    select: { id: true, fullName: true },
  });
}
