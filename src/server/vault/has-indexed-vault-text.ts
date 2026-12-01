import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// True when at least one vault page has text read from it. Search inside only finds that text, so with none it
// can say the files have not been read, instead of "no match".
export async function hasIndexedVaultText(ctx: Ctx): Promise<boolean> {
  await requirePermission(ctx, "vault", "read");
  const page = await getScopedDb(ctx).documentPage.findFirst({
    where: { text: { not: "" }, NOT: { text: null } },
    select: { id: true },
  });
  return page !== null;
}
