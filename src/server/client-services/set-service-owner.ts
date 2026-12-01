import { z } from "zod";
import { writeCompanyOwner } from "@/server/companies/write-company-owner";
import { assertOwnerIsMember } from "@/server/companies/assert-owner-is-member";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { idInput } from "@/server/deadlines/schemas";

const ownerSchema = z.object({ clientServiceId: idInput, ownerUserId: idInput.nullable() });

// Sets or clears the owner of the client a service belongs to (a service has no owner of its own: the "No owner" warning reads the
// client's). Needs services:update and companies:update (it changes the client); the owner must be a member of the workspace. Audited as an owner change on the company.
export async function setServiceOwner(ctx: Ctx, input: unknown) {
  const { clientServiceId, ownerUserId } = parseOrThrow(ownerSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change owners directly.");
  await requirePermission(ctx, "services", "update");
  await requirePermission(ctx, "companies", "update");
  await assertOwnerIsMember(ctx, ownerUserId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const service = await tx.clientService.findFirst({ where: { id: clientServiceId, deletedAt: null }, select: { companyId: true } });
    if (!service) throw new NotFoundError("Service not found.");
    const company = await tx.company.findFirst({ where: { id: service.companyId, deletedAt: null } });
    if (!company) throw new NotFoundError("Company not found.");
    const after = await writeCompanyOwner(tx, ctx, company, ownerUserId);
    return { companyId: after.id, ownerUserId: after.ownerUserId };
  });
}
