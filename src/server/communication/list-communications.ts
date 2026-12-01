import type { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listCommunicationsSchema } from "./schemas";

export type ListCommunicationsInput = z.input<typeof listCommunicationsSchema>;

// Lists logged communications of live companies, newest first. Date range filters on sentAt.
export async function listCommunications(ctx: Ctx, input: ListCommunicationsInput = {}) {
  const data = parseOrThrow(listCommunicationsSchema, input);
  await requirePermission(ctx, "communication", "read");
  const sentAt = data.from || data.to ? { gte: data.from, lte: data.to } : undefined;
  return getScopedDb(ctx).communication.findMany({
    where: {
      companyId: data.companyId ?? (data.companyIds ? { in: data.companyIds } : undefined),
      // Communications of deleted companies are not shown.
      company: { deletedAt: null },
      channel: data.channel ?? (data.channels ? { in: data.channels } : undefined),
      direction: data.direction,
      sentAt,
    },
    orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
    take: data.limit,
  });
}
