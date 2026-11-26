import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { upsertShareCapitalSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

// Creates a share capital line, or updates one when shareCapitalId is given.
export async function upsertShareCapital(ctx: Ctx, input: unknown) {
  const { companyId, shareCapitalId, ...fields } = parseOrThrow(upsertShareCapitalSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const before = shareCapitalId
      ? await tx.shareCapital.findFirst({ where: { id: shareCapitalId, companyId } })
      : null;
    if (shareCapitalId && !before) throw new NotFoundError("Share capital line not found.");
    const after = before
      ? await tx.shareCapital.update({ where: { id: before.id }, data: fields })
      : await tx.shareCapital.create({ data: { ...fields, companyId, workspaceId: ctx.workspaceId } });
    await writeAudit(tx, ctx, {
      action: "SHARE_CAPITAL_SAVED",
      resource: "companies",
      resourceId: companyId,
      summary: "Saved share capital (" + after.shareClass + ")",
      before: before ? auditJson(before) : undefined,
      after: auditJson(after),
    });
    return toPlain(after);
  });
}
