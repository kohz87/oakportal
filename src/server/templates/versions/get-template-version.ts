import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isVersionNumber } from "./is-version-number";

// One kept version of a live template with its text, or NotFoundError.
export async function getTemplateVersion(ctx: Ctx, templateId: string, version: number) {
  await requirePermission(ctx, "templates", "read");
  const row = !isVersionNumber(version) ? null : await getScopedDb(ctx).documentTemplateVersion.findFirst({ where: { templateId, version, template: { deletedAt: null } } });
  if (!row) throw new NotFoundError("That version was not found.");
  return row;
}
