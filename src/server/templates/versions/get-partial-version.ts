import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isVersionNumber } from "./is-version-number";

// One kept version of a live standard clause with its text, or NotFoundError.
export async function getPartialVersion(ctx: Ctx, partialId: string, version: number) {
  await requirePermission(ctx, "partials", "read");
  const row = !isVersionNumber(version) ? null : await getScopedDb(ctx).templatePartialVersion.findFirst({ where: { partialId, version, partial: { deletedAt: null } } });
  if (!row) throw new NotFoundError("That version was not found.");
  return row;
}
