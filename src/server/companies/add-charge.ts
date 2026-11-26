import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertContactExists } from "./assert-contact-exists";
import { addChargeSchema } from "./schemas";
import { writeChargeRow } from "./write-charge-row";

// Registers a charge over a company's assets. activeChargeCount and hasCharges are refreshed in the same transaction.
export async function addCharge(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(addChargeSchema, input);
  await requirePermission(ctx, "companies", "create");
  await assertContactExists(ctx, data.chargeHolderId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    return writeChargeRow(tx, ctx, data);
  });
}
