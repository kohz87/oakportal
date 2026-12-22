import type { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { communicationWhere } from "./communication-where";
import { listCommunicationsSchema } from "./schemas";

export type ListCommunicationsInput = z.input<typeof listCommunicationsSchema>;

// One page of logged communications of live companies, newest first (100 a page unless limit says otherwise). Date range filters on
// sentAt. The order ends on the id, so two communications made in the same instant never repeat or go missing between pages.
export async function listCommunications(ctx: Ctx, input: ListCommunicationsInput = {}) {
  const data = parseOrThrow(listCommunicationsSchema, input);
  await requirePermission(ctx, "communication", "read");
  return getScopedDb(ctx).communication.findMany({
    where: communicationWhere(data),
    orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    skip: (data.page - 1) * data.limit,
    take: data.limit,
  });
}
