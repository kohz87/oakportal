import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { listWorkspaceMembers, type WorkspaceMember } from "@/lib/workspace/list-workspace-members";

// The one answer to "who sent this envelope": the person on its SENT event, else (a draft) its creator. member is null
// when that person is no longer an active member: they are never named or mailed, and nobody stands in for them (the
// wording then names the firm).
export async function loadEnvelopeSender(
  ctx: Ctx,
  envelope: { id: string; createdById: string },
): Promise<{ member: WorkspaceMember | null; firmName: string | null }> {
  const sent = await getScopedDb(ctx).esigningEnvelopeEvent.findFirst({
    where: { envelopeId: envelope.id, recipientId: null, action: "SENT" },
    select: { actorUserId: true },
    orderBy: { createdAt: "asc" },
  });
  const userId = sent?.actorUserId ?? envelope.createdById;
  const [members, firm] = await Promise.all([listWorkspaceMembers(ctx), getWorkspaceFirm(ctx.workspaceId)]);
  return { member: members.find((item) => item.id === userId) ?? null, firmName: firm.name.trim() || null };
}
