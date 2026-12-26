import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadOpenRunTemplates } from "../clear/load-open-run-templates";

// How many automation runs under way still have a document to make from this template. A switch does not reach them.
export async function countOpenRuns(ctx: Ctx, templateId: string): Promise<number> {
  const open = await loadOpenRunTemplates(getScopedDb(ctx));
  return new Set(open.filter((one) => one.templateId === templateId).map((one) => one.runId)).size;
}
