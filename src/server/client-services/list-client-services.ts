import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { toPlain } from "@/server/companies/to-plain";
import { listClientServicesSchema } from "./schemas";
import { loadServiceRuleSummaries } from "./load-service-rule-summaries";

// Every live service of one company (or every archived one with archived: true), newest start first, each with its rule summaries.
export async function listClientServices(ctx: Ctx, input: unknown) {
  const { companyId, archived } = parseOrThrow(listClientServicesSchema, input);
  await requirePermission(ctx, "services", "read");
  const scoped = getScopedDb(ctx);
  const services = await scoped.clientService.findMany({
    where: { companyId, deletedAt: archived ? { not: null } : null },
    orderBy: [{ startDate: "desc" }, { id: "asc" }],
  });
  const rules = await loadServiceRuleSummaries(scoped, services.map((s) => s.id));
  return toPlain(services.map((s) => ({ ...s, rules: rules.get(s.id) ?? [] })));
}
