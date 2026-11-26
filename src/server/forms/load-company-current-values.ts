import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { MappingTarget } from "./mapping-targets";

// What the company holds now for the mapped company fields. Missing company means nothing on file.
export async function loadCompanyCurrentValues(
  ctx: Ctx,
  companyId: string,
  targets: readonly MappingTarget[],
): Promise<Partial<Record<MappingTarget, unknown>>> {
  const company = await getScopedDb(ctx).company.findFirst({
    where: { id: companyId },
    select: { name: true },
  });
  if (!company) return {};
  const values: Partial<Record<MappingTarget, unknown>> = {};
  if (targets.includes("company.name")) values["company.name"] = company.name;
  return values;
}
