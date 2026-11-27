import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { Ctx } from "@/lib/ctx/types";
import { listPrimaryRequestContacts } from "@/server/intake/appliers/list-primary-request-contacts";
import { createAndSendDocumentRequest } from "@/server/requests/create-and-send-document-request";
import { readStoredConfig } from "@/server/pipelines/read-stored-config";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { isStageClaim } from "./is-stage-claim";
import { loadRunnableStage } from "./load-runnable-stage";
import { readStageSetting } from "@/server/pipelines/read-stage-setting";
import { recordStageLink } from "./record-stage-link";
import { requireTaskCompany } from "./require-task-company";
import { runStageSchema } from "./stage-run-schemas";
import { withStageClaim } from "./with-stage-claim";

// Document request stage: creates and sends a document request with the stage's items to the company's primary contacts
// (the existing createAndSendDocumentRequest) and remembers it on the stage. The stage completes when the request is
// fulfilled (completeStagesLinkedTo, or the stage job) or by hand.
export async function sendStageDocumentRequest(ctx: Ctx, input: unknown): Promise<{ requestId: string }> {
  const { stageId } = parseOrThrow(runStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, stageId, "DOCUMENT_REQUEST");
  if (stage.linkedRecordId && !isStageClaim(stage.linkedRecordId)) throw new ConflictError("The request was already sent for this stage.");
  const companyId = requireTaskCompany(task.companyId);
  const items = readStoredConfig(stage.actionConfig).items;
  const titles = Array.isArray(items) ? items.filter((item): item is string => typeof item === "string") : [];
  if (titles.length === 0) throw new ValidationError("Add the documents to ask for in the pipeline settings first.");
  const contacts = await listPrimaryRequestContacts(ctx, companyId);
  if (contacts.length === 0) throw new ValidationError("The company has no primary contact with an email address.");
  // Claim the stage before the request is created and mailed, so a double click sends one.
  return withStageClaim(ctx, stage.id, async () => {
    const created = await createAndSendDocumentRequest(ctx, {
      companyId,
      message: readStageSetting(stage.actionConfig, "message"),
      dueDate: task.dueDate ? storedDayKey(task.dueDate) : null,
      reminderIntervalDays: 3,
      recipientContactIds: contacts.map((contact) => contact.contactId),
      items: titles,
    });
    await recordStageLink(ctx, {
      taskId: task.id,
      stageId: stage.id,
      linkedRecordId: created.id,
      action: "TASK_STAGE_REQUEST_SENT",
      summary: "Sent a document request for " + task.title,
    });
    return { requestId: created.id };
  });
}
