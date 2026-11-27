import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ValidationError } from "@/lib/errors";
import { maskConversation } from "./mask-conversation";
import { getConversation } from "./get-conversation";
import { continueConversationSchema } from "./schemas";

const MAX_MESSAGES = 200;

// Adds messages to the end of one of the person's own conversations (masked like a first save).
export async function continueConversation(ctx: Ctx, input: unknown): Promise<{ id: string; messageCount: number }> {
  const { id, messages } = parseOrThrow(continueConversationSchema, input);
  const current = await getConversation(ctx, { id });
  const added = maskConversation(current.title, messages).messages;
  const all = [...current.messages, ...added];
  if (all.length > MAX_MESSAGES) throw new ValidationError("A saved conversation holds up to 200 messages.", {});
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.savedConversation.update({ where: { id }, data: { messages: all, messageCount: all.length } });
    await writeAudit(tx, ctx, {
      action: "CONVERSATION_CONTINUED",
      resource: "saved-conversation",
      resourceId: id,
      summary: "Added " + added.length + " message(s) to conversation \"" + current.title + "\"",
    });
  });
  return { id, messageCount: all.length };
}
