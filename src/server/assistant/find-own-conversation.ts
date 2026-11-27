import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { ownPerson } from "./own-person";

// One of the signed-in person's conversations. Someone else's reads as "not found", never "forbidden".
export async function findOwnConversation(ctx: Ctx, id: string) {
  const ownerId = ownPerson(ctx);
  const row = await getScopedDb(ctx).savedConversation.findFirst({ where: { id, ownerId } });
  if (!row) throw new NotFoundError("Conversation not found.");
  return row;
}
