import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { repairSections } from "./convert-word/repair-sections";

// One live section with its editor JSON, without the mistakes of an old conversion (repair-old-conversion.ts), or NotFoundError.
export async function getPartial(ctx: Ctx, id: string) {
  await requirePermission(ctx, "partials", "read");
  const db = getScopedDb(ctx);
  const row = await db.templatePartial.findFirst({ where: { id, deletedAt: null } });
  if (!row) throw new NotFoundError("Section not found.");
  return (await repairSections(db, [row]))[0]!;
}
