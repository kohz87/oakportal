import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isAgreementTag } from "@/lib/templates/oak-doc/is-agreement-tag";
import { ensureUnsupportedTags } from "../ensure-unsupported-tags";

// The Word templates that hold a service agreement. Their files may have to be read, so this is asked before the locks are taken, never under them. Saves nothing: a dry run changes no row.
export async function wordAgreementIds(ctx: Ctx): Promise<Set<string>> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({ where: { deletedAt: null, contentJson: { path: ["oakDoc"], not: Prisma.AnyNull } }, select: { id: true, contentJson: true } });
  const held = await Promise.all(rows.map(async (row) => ((await ensureUnsupportedTags(ctx, row, false)).some(isAgreementTag) ? [row.id] : [])));
  return new Set(held.flat());
}
