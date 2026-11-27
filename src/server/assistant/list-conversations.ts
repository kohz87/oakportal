import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ownPerson } from "./own-person";

export interface ConversationSummary {
  id: string;
  title: string;
  messageCount: number;
  updatedAt: Date;
}

// The signed-in person's own saved conversations, newest first. Messages are not loaded.
export async function listConversations(ctx: Ctx): Promise<ConversationSummary[]> {
  const ownerId = ownPerson(ctx);
  return getScopedDb(ctx).savedConversation.findMany({
    where: { ownerId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, messageCount: true, updatedAt: true },
    take: 200,
  });
}
