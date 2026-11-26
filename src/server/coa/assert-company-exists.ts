import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";

export async function assertCompanyExists(ctx: Ctx, companyId: string): Promise<void> {
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId }, select: { id: true } });
  if (!company) throw new ValidationError("The company was not found.", { companyId: ["Choose an existing company."] });
}
