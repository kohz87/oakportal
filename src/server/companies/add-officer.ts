import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertContactExists } from "./assert-contact-exists";
import { addOfficerSchema } from "./schemas";
import { writeOfficerRow } from "./write-officer-row";

// Adds an officer to a live company. A plain ID number is encrypted and hashed; only last4 is kept readable.
export async function addOfficer(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(addOfficerSchema, input);
  await requirePermission(ctx, "companies", "create");
  await assertContactExists(ctx, data.contactId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    return writeOfficerRow(tx, ctx, data);
  });
}
