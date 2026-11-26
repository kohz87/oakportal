import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertContactExists } from "./assert-contact-exists";
import { addShareholderSchema } from "./schemas";
import { writeShareholderRow } from "./write-shareholder-row";

// Adds a shareholding to a live company. Share counts are stored as BigInt and returned as strings.
export async function addShareholder(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(addShareholderSchema, input);
  await requirePermission(ctx, "companies", "create");
  await assertContactExists(ctx, data.contactId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    return writeShareholderRow(tx, ctx, data);
  });
}
