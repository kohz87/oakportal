import { writeAudit } from "@/lib/audit/write-audit";
import { codeInSentence } from "@/lib/labels/code-in-sentence";
import type { Ctx } from "@/lib/ctx/types";
import type { z } from "zod";
import { auditJson } from "./audit-json";
import { fullAddressOf } from "./full-address-of";
import type { registeredAddressSchema } from "./schemas";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toPlain } from "./to-plain";

export type AddressParts = z.output<typeof registeredAddressSchema>;

const COMPARED_PARTS = ["block", "streetName", "level", "unit", "buildingName", "postalCode"] as const;

// Writes a new current address of one type inside the caller's transaction. The previous current address of that
// type is kept as history. With skipIfUnchanged, an identical current address is left alone (returns null).
export async function writeCompanyAddress(
  tx: ScopedTx,
  ctx: Ctx,
  companyId: string,
  addressType: "REGISTERED_OFFICE" | "MAILING" | "RESIDENTIAL" | "BUSINESS",
  parts: AddressParts,
  skipIfUnchanged = false,
) {
  const { effectiveFrom, ...fields } = parts;
  const previous = await tx.companyAddress.findFirst({ where: { companyId, addressType, isCurrent: true } });
  if (skipIfUnchanged && previous && COMPARED_PARTS.every((key) => (previous[key] ?? null) === (fields[key] ?? null))) {
    return null;
  }
  if (previous) {
    await tx.companyAddress.update({
      where: { id: previous.id },
      data: { isCurrent: false, effectiveTo: effectiveFrom ?? new Date() },
    });
  }
  const row = await tx.companyAddress.create({
    data: {
      ...fields,
      addressType,
      effectiveFrom,
      fullAddress: fullAddressOf(parts),
      isCurrent: true,
      companyId,
      workspaceId: ctx.workspaceId,
    },
  });
  await writeAudit(tx, ctx, {
    action: "COMPANY_ADDRESS_SET",
    resource: "companies",
    resourceId: companyId,
    summary: "Set " + codeInSentence(addressType) + " address",
    before: previous ? auditJson(previous) : undefined,
    after: auditJson(row),
  });
  return toPlain(row);
}
