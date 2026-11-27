import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { findOwnConversation } from "./find-own-conversation";
import { renameConversationSchema } from "./schemas";

// Renames one of the person's own conversations.
export async function renameConversation(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { id, title } = parseOrThrow(renameConversationSchema, input);
  const before = await findOwnConversation(ctx, id);
  const next = maskIdText(title);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.savedConversation.update({ where: { id }, data: { title: next } });
    await writeAudit(tx, ctx, {
      action: "CONVERSATION_RENAMED",
      resource: "saved-conversation",
      resourceId: id,
      summary: "Renamed conversation \"" + before.title + "\" to \"" + next + "\"",
    });
  });
  return { id };
}
