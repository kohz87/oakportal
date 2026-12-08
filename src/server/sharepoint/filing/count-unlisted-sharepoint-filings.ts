import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { FILING_LIST_LIMIT, openFilingWhere } from "./open-filing-where";

// How many open filings the status list leaves out because it shows only the first few (the stuck ones come first), so the page can say "and N more". For staff who can read e-signing.
export async function countUnlistedSharePointFilings(ctx: Ctx): Promise<number> {
  await requirePermission(ctx, "esigning", "read");
  const open = await getScopedDb(ctx).esigningSharePointFiling.count({ where: openFilingWhere() });
  return Math.max(0, open - FILING_LIST_LIMIT);
}
