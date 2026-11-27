import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { autoCompleteStage } from "./auto-complete-stage";
import { isLinkedRecordAnswered } from "./is-linked-record-answered";

// Completes the open stages that started the given form link or document request, once that record is answered (a form
// link has a submission, a request is fully resolved; a request with items still missing leaves the stage open). Called
// from the places a response arrives. It never throws, so those places never fail because of it. Returns how many completed.
export async function completeStagesLinkedTo(
  workspaceId: string,
  actionType: "FORM_REQUEST" | "DOCUMENT_REQUEST",
  linkedRecordId: string,
  actorName: string,
): Promise<number> {
  try {
    const ctx = makeSystemCtx(workspaceId, actorName, ["tasks:read"]);
    if (!(await isLinkedRecordAnswered(ctx, actionType, linkedRecordId))) return 0;
    const stages = await getScopedDb(ctx).taskStage.findMany({
      where: { actionType, linkedRecordId, status: { in: ["NOT_STARTED", "IN_PROGRESS", "WAITING"] } },
      select: { id: true },
    });
    let done = 0;
    for (const stage of stages) if (await autoCompleteStage(workspaceId, stage.id, actorName, actionType)) done++;
    return done;
  } catch {
    return 0;
  }
}
