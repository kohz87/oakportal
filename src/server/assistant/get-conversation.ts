import type { Ctx } from "@/lib/ctx/types";
import { conversationIdSchema, conversationMessageSchema, type ConversationMessage } from "./schemas";
import { findOwnConversation } from "./find-own-conversation";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

export interface OpenConversation {
  id: string;
  title: string;
  messages: ConversationMessage[];
  updatedAt: Date;
}

// Opens one of the person's own conversations with its messages. Another person's id is "not found".
export async function getConversation(ctx: Ctx, input: unknown): Promise<OpenConversation> {
  const { id } = parseOrThrow(conversationIdSchema, input);
  const row = await findOwnConversation(ctx, id);
  const parsed = conversationMessageSchema.array().safeParse(row.messages);
  return { id: row.id, title: row.title, messages: parsed.success ? parsed.data : [], updatedAt: row.updatedAt };
}
