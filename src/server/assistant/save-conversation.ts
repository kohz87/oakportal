import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskConversation } from "./mask-conversation";
import { ownPerson } from "./own-person";
import { saveConversationSchema } from "./schemas";

// Saves a conversation as the signed-in person's own. ID numbers are masked before anything is stored.
export async function saveConversation(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const data = parseOrThrow(saveConversationSchema, input);
  const ownerId = ownPerson(ctx);
  const saved = maskConversation(data.title, data.messages);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.savedConversation.create({
      data: { workspaceId: ctx.workspaceId, ownerId, title: saved.title, messages: saved.messages, messageCount: saved.messages.length },
      select: { id: true },
    });
    await writeAudit(tx, ctx, {
      action: "CONVERSATION_SAVED",
      resource: "saved-conversation",
      resourceId: row.id,
      summary: "Saved conversation \"" + saved.title + "\" (" + saved.messages.length + " messages)",
    });
    return row;
  });
}
