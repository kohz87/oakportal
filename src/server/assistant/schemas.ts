import { z } from "zod";

export const MESSAGE_ROLES = ["user", "assistant", "tool"] as const;

export const conversationMessageSchema = z.object({
  role: z.enum(MESSAGE_ROLES),
  content: z.string().max(20_000, "Keep each message under 20,000 characters."),
  // The tool that produced a "tool" message, for display only.
  toolName: z.string().trim().max(80).optional(),
});

export type ConversationMessage = z.infer<typeof conversationMessageSchema>;

const titleSchema = z.string().trim().min(1, "Give the conversation a title.").max(120, "Keep the title under 120 characters.");
const messagesSchema = z.array(conversationMessageSchema).min(1, "Add at least one message.").max(200, "A saved conversation holds up to 200 messages.");
const idSchema = z.string().trim().min(1).max(64);

export const saveConversationSchema = z.object({ title: titleSchema, messages: messagesSchema });
export const renameConversationSchema = z.object({ id: idSchema, title: titleSchema });
export const conversationIdSchema = z.object({ id: idSchema });
export const continueConversationSchema = z.object({ id: idSchema, messages: messagesSchema });
