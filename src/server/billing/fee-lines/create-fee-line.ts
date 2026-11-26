import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { createFeeLineSchema } from "../schemas";
import { toFeeLineData } from "./to-fee-line-data";

// Adds a fee line to a client service. A service still waiting for its billing review becomes configured.
export async function createFeeLine(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "create");
  const data = parseOrThrow(createFeeLineSchema, input);
  const fields = toFeeLineData({ ...data, tieredPricing: data.tieredPricing ?? null });
  return getScopedDb(ctx).$transaction(async (tx) => {
    const service = await tx.clientService.findFirst({
      where: { id: data.clientServiceId, deletedAt: null },
      select: { id: true, serviceName: true, billingDisposition: true },
    });
    if (!service) throw new NotFoundError("Client service not found.");
    const row = await tx.clientServiceFeeLine.create({
      data: { ...fields, workspaceId: ctx.workspaceId, clientServiceId: service.id, isActive: true },
    });
    if (service.billingDisposition === "UNREVIEWED") {
      await tx.clientService.update({ where: { id: service.id }, data: { billingDisposition: "CONFIGURED" } });
    }
    await writeAudit(tx, ctx, {
      action: "FEE_LINE_CREATED",
      resource: "billing",
      resourceId: row.id,
      summary: "Added fee \"" + data.description + "\" to " + service.serviceName,
      after: { description: data.description, amount: data.amount, billingTiming: data.billingTiming },
    });
    return { id: row.id };
  });
}
