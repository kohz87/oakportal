import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadUserNames } from "@/lib/workspace/load-user-names";

export type TaskRefInput = { companyId: string | null; ownerId: string | null; pipelineVersionId: string };
export type TaskRefs = {
  companyName: Map<string, string>;
  ownerName: Map<string, string>;
  versionInfo: Map<string, { version: number; pipelineId: string; pipelineName: string }>;
};

// Names for the company, owner and pipeline of a set of tasks, loaded with separate queries.
export async function loadTaskRefs(ctx: Ctx, tasks: readonly TaskRefInput[]): Promise<TaskRefs> {
  const scoped = getScopedDb(ctx);
  const companyIds = [...new Set(tasks.flatMap((task) => (task.companyId ? [task.companyId] : [])))];
  const ownerIds = [...new Set(tasks.flatMap((task) => (task.ownerId ? [task.ownerId] : [])))];
  const versionIds = [...new Set(tasks.map((task) => task.pipelineVersionId))];
  const [companies, versions, owners] = await Promise.all([
    companyIds.length === 0 ? [] : scoped.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
    versionIds.length === 0 ? [] : scoped.taskPipelineVersion.findMany({
      where: { id: { in: versionIds } },
      select: { id: true, version: true, pipelineId: true },
    }),
    loadUserNames(ctx, ownerIds),
  ]);
  const pipelineIds = [...new Set(versions.map((version) => version.pipelineId))];
  const pipelines = pipelineIds.length === 0 ? [] : await scoped.taskPipeline.findMany({
    where: { id: { in: pipelineIds } },
    select: { id: true, name: true },
  });
  const pipelineName = new Map(pipelines.map((pipeline) => [pipeline.id, pipeline.name]));
  return {
    companyName: new Map(companies.map((company) => [company.id, company.name])),
    ownerName: owners,
    versionInfo: new Map(versions.map((version) => [version.id, {
      version: version.version,
      pipelineId: version.pipelineId,
      pipelineName: pipelineName.get(version.pipelineId) ?? "",
    }])),
  };
}
