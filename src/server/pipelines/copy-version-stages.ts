import { readStoredConfig } from "./read-stored-config";
import type { StoredStageConfig } from "./stage-action-config";
import { jsonObject } from "./json-object";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Copies the stages of one version into another. Branches are re-pointed at the copied stage ids.
export async function copyVersionStages(tx: ScopedTx, workspaceId: string, fromVersionId: string, toVersionId: string) {
  const source = await tx.taskPipelineStage.findMany({
    where: { versionId: fromVersionId },
    orderBy: { position: "asc" },
    select: { id: true, name: true, description: true, position: true, actionType: true, icon: true, isRequired: true, limitDays: true, actionConfig: true },
  });
  const idMap = new Map<string, string>();
  for (const stage of source) {
    const config = readStoredConfig(stage.actionConfig);
    const created = await tx.taskPipelineStage.create({
      data: {
        workspaceId,
        versionId: toVersionId,
        name: stage.name,
        description: stage.description,
        position: stage.position,
        actionType: stage.actionType,
        icon: stage.icon,
        isRequired: stage.isRequired,
        limitDays: stage.limitDays,
        actionConfig: jsonObject({ ...config, branches: [] }),
      },
      select: { id: true },
    });
    idMap.set(stage.id, created.id);
  }
  for (const stage of source) {
    const config = readStoredConfig(stage.actionConfig);
    if (config.branches.length === 0) continue;
    const branches = config.branches.flatMap((branch) => {
      const target = idMap.get(branch.goToStageId);
      return target ? [{ outcomeType: branch.outcomeType, goToStageId: target }] : [];
    });
    const next: StoredStageConfig = { ...config, branches };
    await tx.taskPipelineStage.updateMany({
      where: { versionId: toVersionId, id: idMap.get(stage.id) },
      data: { actionConfig: jsonObject(next) },
    });
  }
  return source.length;
}
