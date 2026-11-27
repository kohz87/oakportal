import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Whether the record a stage started is answered: a form link has a submission, a document request is resolved.
export async function isLinkedRecordAnswered(ctx: Ctx, actionType: "FORM_REQUEST" | "DOCUMENT_REQUEST", linkedId: string): Promise<boolean> {
  const scoped = getScopedDb(ctx);
  if (actionType === "FORM_REQUEST") {
    return (await scoped.contactFormLink.findFirst({ where: { id: linkedId, submissionId: { not: null } }, select: { id: true } })) !== null;
  }
  return (await scoped.clientRequest.findFirst({ where: { id: linkedId, status: "REQUEST_RESOLVED" }, select: { id: true } })) !== null;
}
