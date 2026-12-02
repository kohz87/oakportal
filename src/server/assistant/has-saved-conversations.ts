import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ownPerson } from "./own-person";

// True when the signed-in person has at least one saved conversation (Ask Score shows its "Earlier questions" button only then; the profile menu always lists the page).
export async function hasSavedConversations(ctx: Ctx): Promise<boolean> {
  const ownerId = ownPerson(ctx);
  const first = await getScopedDb(ctx).savedConversation.findFirst({ where: { ownerId }, select: { id: true } });
  return first !== null;
}
