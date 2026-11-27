import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { Ctx } from "@/lib/ctx/types";
import { completeTaskStage } from "../complete-task-stage";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { isStageClaim } from "./is-stage-claim";
import { findOrCreateService } from "./find-or-create-service";
import { loadRunnableStage } from "./load-runnable-stage";
import { readStageSetting } from "@/server/pipelines/read-stage-setting";
import { recordStageLink } from "./record-stage-link";
import { requireTaskCompany } from "./require-task-company";
import { runStageSchema } from "./stage-run-schemas";
import { withStageClaim } from "./with-stage-claim";

// Create service stage: creates a client service for the task's company from the chosen catalog variant (the existing
// assignServiceVariant, which needs services:create and takes a lock per company and variant around its own existing-service
// check) and completes the stage. The stage is claimed first with a conditional update, so a double click (two tabs, two
// people) creates one service. A service the company already has for this variant is linked instead, which needs
// services:read only. The service id is saved on the stage before completing, so a retry after a failure between the two steps
// does not hit "already has an active service".
export async function createStageService(ctx: Ctx, input: unknown): Promise<{ serviceId: string; created: boolean }> {
  const { stageId } = parseOrThrow(runStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, stageId, "CREATE_SERVICE");
  const companyId = requireTaskCompany(task.companyId);
  const variantId = readStageSetting(stage.actionConfig, "serviceVariantId");
  if (!variantId) throw new ValidationError("Choose a service in the pipeline settings first.");
  let serviceId = isStageClaim(stage.linkedRecordId) ? null : stage.linkedRecordId;
  let created = false;
  if (!serviceId) {
    const found = await withStageClaim(ctx, stage.id, async () => {
      const link = await findOrCreateService(ctx, companyId, variantId);
      await recordStageLink(ctx, {
        taskId: task.id,
        stageId: stage.id,
        linkedRecordId: link.serviceId,
        action: "TASK_STAGE_SERVICE_CREATED",
        summary: (link.created ? "Created" : "Linked") + " a client service from " + stage.name + " on " + task.title,
      });
      return link;
    });
    serviceId = found.serviceId;
    created = found.created;
  }
  await completeTaskStage(ctx, { stageId: stage.id });
  return { serviceId, created };
}
