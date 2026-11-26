import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "./assert-company-live";
import { upsertShareCapitalSchema } from "./schemas";
import { writeShareCapital } from "./write-share-capital";

// Creates a share capital line, or updates one when shareCapitalId is given.
export async function upsertShareCapital(ctx: Ctx, input: unknown) {
  const { companyId, shareCapitalId, ...fields } = parseOrThrow(upsertShareCapitalSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    return (await writeShareCapital(tx, ctx, companyId, shareCapitalId, fields)).after;
  });
}
