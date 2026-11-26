import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertOwnerIsMember } from "./assert-owner-is-member";
import { assignCompanyOwnerSchema } from "./schemas";
import { toPlain } from "./to-plain";
import { writeCompanyOwner } from "./write-company-owner";

// Sets or clears the owner (a user) of a live company. Null clears the owner. The owner must be a member of the
// caller's workspace.
export async function assignCompanyOwner(ctx: Ctx, input: unknown) {
  const { companyId, ownerUserId } = parseOrThrow(assignCompanyOwnerSchema, input);
  await requirePermission(ctx, "companies", "update");
  await assertOwnerIsMember(ctx, ownerUserId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    return toPlain(await writeCompanyOwner(tx, ctx, before, ownerUserId));
  });
}
