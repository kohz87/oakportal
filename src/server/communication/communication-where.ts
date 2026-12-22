import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { listCommunicationsSchema } from "./schemas";

// The filter of the communication lists, shared by the list, its count and the sort keys so a pager's total is the list's own.
// Communications of deleted companies are never shown. The date range filters on sentAt.
export function communicationWhere(data: z.output<typeof listCommunicationsSchema>): Prisma.CommunicationWhereInput {
  const sentAt = data.from || data.to ? { gte: data.from, lte: data.to } : undefined;
  return {
    companyId: data.companyId ?? (data.companyIds ? { in: data.companyIds } : undefined),
    company: { deletedAt: null },
    channel: data.channel ?? (data.channels ? { in: data.channels } : undefined),
    direction: data.direction,
    sentAt,
    ...(data.ids ? { id: { in: data.ids } } : {}),
  };
}
