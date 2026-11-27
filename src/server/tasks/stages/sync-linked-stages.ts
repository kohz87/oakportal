import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { autoCompleteStage } from "./auto-complete-stage";
import { isLinkedRecordAnswered } from "./is-linked-record-answered";

// Catch-up for the response hooks: completes open Form request stages whose link now has a submission, and open Document
// request stages whose request is resolved, in case the live hook missed one. Returns how many completed.
export async function syncLinkedStages(workspaceId: string): Promise<number> {
  const ctx = makeSystemCtx(workspaceId, "Stage sync", ["tasks:read"]);
  const stages = await getScopedDb(ctx).taskStage.findMany({
    where: { actionType: { in: ["FORM_REQUEST", "DOCUMENT_REQUEST"] }, status: { in: ["NOT_STARTED", "IN_PROGRESS", "WAITING"] }, linkedRecordId: { not: null } },
    select: { id: true, actionType: true, linkedRecordId: true },
  });
  let done = 0;
  for (const stage of stages) {
    const kind = stage.actionType === "FORM_REQUEST" ? "FORM_REQUEST" : "DOCUMENT_REQUEST";
    const answered = await isLinkedRecordAnswered(ctx, kind, stage.linkedRecordId as string);
    if (answered && (await autoCompleteStage(workspaceId, stage.id, "Stage sync"))) done++;
  }
  return done;
}
