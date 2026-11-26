import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { setCompanyAddressSchema } from "./schemas";
import { writeCompanyAddress } from "./write-company-address";

// Sets the current address of one type. The previous current address of that type is kept as history.
export async function setCompanyAddress(ctx: Ctx, input: unknown) {
  const { companyId, addressType, ...parts } = parseOrThrow(setCompanyAddressSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    return writeCompanyAddress(tx, ctx, companyId, addressType, parts);
  });
}
