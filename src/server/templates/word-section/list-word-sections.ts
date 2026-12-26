import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type WordSectionRow = { id: string; name: string; version: number };

// The live sections of the library that are still Word files from Oakcloud, by name. Their text is not read.
export async function listWordSections(ctx: Ctx): Promise<WordSectionRow[]> {
  await requirePermission(ctx, "partials", "read");
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { deletedAt: null, contentJson: { path: ["oakDoc"], not: Prisma.AnyNull } }, orderBy: { name: "asc" }, select: { id: true, name: true, displayName: true, version: true } });
  return rows.map(({ id, name, displayName, version }) => ({ id, name: displayName ?? name, version }));
}
