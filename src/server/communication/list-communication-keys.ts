import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { communicationWhere } from "./communication-where";
import { listCommunicationsSchema } from "./schemas";
import type { ListCommunicationsInput } from "./list-communications";

// The few fields that order a communication list, for every match and in the list's own order (never the text of a message). A column
// sort puts all of them in order, and the page's rows are then read in full by id. Page and limit are ignored.
export async function listCommunicationKeys(ctx: Ctx, input: ListCommunicationsInput = {}) {
  const data = parseOrThrow(listCommunicationsSchema, input);
  await requirePermission(ctx, "communication", "read");
  return getScopedDb(ctx).communication.findMany({
    where: communicationWhere(data),
    orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    select: { id: true, companyId: true, direction: true, subject: true, fromUserId: true, fromEmail: true, externalMessageId: true, sentAt: true, createdAt: true },
  });
}
