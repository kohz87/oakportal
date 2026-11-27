import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findOwnConversation } from "./find-own-conversation";
import { conversationIdSchema } from "./schemas";

// Deletes one of the person's own conversations for good (it has no recycle bin: it was private to them).
export async function deleteConversation(ctx: Ctx, input: unknown): Promise<{ deleted: true }> {
  const { id } = parseOrThrow(conversationIdSchema, input);
  const row = await findOwnConversation(ctx, id);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.savedConversation.delete({ where: { id } });
    await writeAudit(tx, ctx, {
      action: "CONVERSATION_DELETED",
      resource: "saved-conversation",
      resourceId: id,
      summary: "Deleted conversation \"" + row.title + "\" (" + row.messageCount + " messages)",
    });
  });
  return { deleted: true };
}
