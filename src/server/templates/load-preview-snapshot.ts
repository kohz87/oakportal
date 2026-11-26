import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { loadCompanySnapshot, type PreviewSnapshot } from "./load-company-snapshot";

export type { PreviewSnapshot };

// Sample data for previews and PDFs: the first live company in the workspace, loaded like any other company.
export async function loadPreviewSnapshot(ctx: Ctx): Promise<PreviewSnapshot> {
  const first = await getScopedDb(ctx).company.findFirst({
    where: { deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!first) throw new NotFoundError("Add a company before previewing a template.");
  return loadCompanySnapshot(ctx, first.id);
}
