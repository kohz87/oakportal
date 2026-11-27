import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

export const AD_HOC_TASK_TITLE = "Ad hoc task";

// The title of a task started from the New task form: "<Pipeline> - <Company>". The names are read here, in the
// caller's workspace, so a title can never name a company or pipeline that is not really picked.
export async function buildTaskTitle(ctx: Ctx, input: { pipelineVersionId?: string | null; companyId?: string | null }): Promise<string> {
  const db = getScopedDb(ctx);
  let base = AD_HOC_TASK_TITLE;
  if (input.pipelineVersionId) {
    const version = await db.taskPipelineVersion.findFirst({ where: { id: input.pipelineVersionId }, select: { pipelineId: true } });
    if (!version) throw new NotFoundError("Pipeline version not found.");
    const pipeline = await db.taskPipeline.findFirst({ where: { id: version.pipelineId }, select: { name: true } });
    if (!pipeline) throw new NotFoundError("Pipeline not found.");
    base = pipeline.name;
  }
  if (!input.companyId) return base.slice(0, 300);
  const company = await db.company.findFirst({ where: { id: input.companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  return (base + " - " + company.name).slice(0, 300);
}
