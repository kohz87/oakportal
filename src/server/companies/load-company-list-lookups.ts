import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { CompanyListFound } from "./company-list-select";

// The owner names and registered-office addresses of some companies, looked up together (a list row shows both).
export async function loadCompanyListLookups(ctx: Ctx, found: readonly CompanyListFound[]) {
  const scoped = getScopedDb(ctx);
  const addresses = await scoped.companyAddress.findMany({
    where: { companyId: { in: found.map((row) => row.id) }, addressType: "REGISTERED_OFFICE", isCurrent: true },
    select: { companyId: true, fullAddress: true },
  });
  const owners = await loadUserNames(ctx, found.flatMap((row) => (row.ownerUserId ? [row.ownerUserId] : [])));
  return { addressOf: new Map(addresses.map((row) => [row.companyId, row.fullAddress])), owners };
}
