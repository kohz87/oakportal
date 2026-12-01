import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { communicationAuditSnapshot } from "./communication-audit-snapshot";
import { isManualCommunication } from "./is-manual-communication";
import { updateCommunicationSchema } from "./schemas";

// Edits a call, meeting or note that someone logged by hand: channel (call, meeting or note), direction, subject, notes and when it happened.
// Emails, portal messages and texts are records of what was sent and cannot be edited. The audit entry keeps who logged it, when
// and the length and fingerprint of the old and new notes, not the notes themselves.
export async function updateCommunication(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(updateCommunicationSchema, input);
  await requirePermission(ctx, "communication", "update");
  assertNotAgent(ctx, "Agents cannot edit a logged communication.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.communication.findFirst({ where: { id: data.communicationId, company: { deletedAt: null } } });
    if (!before) throw new NotFoundError("Communication not found.");
    if (!isManualCommunication(before)) {
      throw new ValidationError("Only a call, meeting or note logged by hand can be edited.", { body: ["Only a call, meeting or note logged by hand can be edited."] });
    }
    // The time is changed only when it differs (to the minute) from the one shown on the form, so saving other changes never moves a time
    // that has seconds; a blank box keeps it.
    const shown = Math.floor((before.sentAt ?? before.createdAt).getTime() / 60000);
    const moved = data.sentAt !== undefined && Math.floor(data.sentAt.getTime() / 60000) !== shown;
    const row = await tx.communication.update({
      where: { id: before.id },
      data: { channel: data.channel, direction: data.direction, subject: data.subject ? data.subject : null, body: data.body, ...(moved ? { sentAt: data.sentAt } : {}) },
    });
    await writeAudit(tx, ctx, {
      action: "COMMUNICATION_UPDATED",
      resource: "communication",
      resourceId: row.id,
      summary: "Edited a logged " + row.channel.toLowerCase() + (moved ? " (changed when it happened)" : ""),
      before: communicationAuditSnapshot(before),
      after: communicationAuditSnapshot(row),
    });
    return row;
  });
}
