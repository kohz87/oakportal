import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { communicationWhere } from "./communication-where";
import { listCommunicationsSchema } from "./schemas";
import type { ListCommunicationsInput } from "./list-communications";

// How many communications listCommunications would list for the same filters, over all pages.
export async function countCommunications(ctx: Ctx, input: ListCommunicationsInput = {}): Promise<number> {
  const data = parseOrThrow(listCommunicationsSchema, input);
  await requirePermission(ctx, "communication", "read");
  return getScopedDb(ctx).communication.count({ where: communicationWhere(data) });
}
