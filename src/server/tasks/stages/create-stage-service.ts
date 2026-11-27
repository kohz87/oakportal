import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { Ctx } from "@/lib/ctx/types";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { completeTaskStage } from "../complete-task-stage";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { loadRunnableStage } from "./load-runnable-stage";
import { readStageSetting } from "@/server/pipelines/read-stage-setting";
import { recordStageLink } from "./record-stage-link";
import { requireTaskCompany } from "./require-task-company";
import { runStageSchema } from "./stage-run-schemas";

// Create service stage: creates a client service for the task's company from the chosen catalog variant (the existing
// assignServiceVariant, which needs services:create) and completes the stage. The service id is saved on the stage
// before completing, and a service the company already has for this variant is adopted, so a retry after a failure
// between the two steps does not hit "already has an active service".
export async function createStageService(ctx: Ctx, input: unknown): Promise<{ serviceId: string; created: boolean }> {
  const { stageId } = parseOrThrow(runStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, stageId, "CREATE_SERVICE");
  const companyId = requireTaskCompany(task.companyId);
  const variantId = readStageSetting(stage.actionConfig, "serviceVariantId");
  if (!variantId) throw new ValidationError("Choose a service in the pipeline settings first.");
  let serviceId = stage.linkedRecordId;
  let created = false;
  if (!serviceId) {
    const existing = await getScopedDb(ctx).clientService.findFirst({
      where: { companyId, serviceVariantId: variantId, deletedAt: null, status: { not: "ENDED" } },
      select: { id: true },
    });
    if (existing) {
      serviceId = existing.id;
    } else {
      const result = await assignServiceVariant(ctx, { companyId, serviceVariantId: variantId, startDate: singaporeDayKey(new Date()), parameterValues: {} });
      if (!("service" in result)) throw new ValidationError("The service could not be created.");
      serviceId = result.service.id;
      created = true;
    }
    await recordStageLink(ctx, {
      taskId: task.id,
      stageId: stage.id,
      linkedRecordId: serviceId,
      action: "TASK_STAGE_SERVICE_CREATED",
      summary: (created ? "Created" : "Linked") + " a client service from " + stage.name + " on " + task.title,
    });
  }
  await completeTaskStage(ctx, { stageId: stage.id });
  return { serviceId, created };
}
