import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The company every preview is filled in for: the first live one of the workspace.
export async function sampleCompanyId(ctx: Ctx): Promise<string> {
  const first = await getScopedDb(ctx).company.findFirst({ where: { deletedAt: null }, orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!first) throw new NotFoundError("Add a company before previewing a template.");
  return first.id;
}
