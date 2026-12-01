import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { communicationAuditSnapshot } from "./communication-audit-snapshot";
import { isManualCommunication } from "./is-manual-communication";
import { removeCommunicationSchema } from "./schemas";

// Removes a call, meeting or note that someone logged by hand. The audit entry keeps who logged it, when, the channel and
// subject, and the length and fingerprint of the notes, not the notes themselves. Emails, portal messages and texts cannot be removed here.
export async function removeCommunication(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(removeCommunicationSchema, input);
  await requirePermission(ctx, "communication", "delete");
  assertNotAgent(ctx, "Agents cannot remove a logged communication.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.communication.findFirst({ where: { id: data.communicationId, company: { deletedAt: null } } });
    if (!row) throw new NotFoundError("Communication not found.");
    if (!isManualCommunication(row)) {
      throw new ValidationError("Only a call, meeting or note logged by hand can be removed.", {});
    }
    await tx.communication.delete({ where: { id: row.id } });
    await writeAudit(tx, ctx, {
      action: "COMMUNICATION_REMOVED",
      resource: "communication",
      resourceId: row.id,
      summary: "Removed a logged " + row.channel.toLowerCase(),
      before: { companyId: row.companyId, ...communicationAuditSnapshot(row) },
    });
    return { id: row.id, removed: true };
  });
}
