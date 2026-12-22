import type { Prisma } from "@/generated/prisma/client";
import { EVENT_MAX_ATTEMPTS } from "./automation-run-constants";

// Events a worker may take now: waiting and due, or held by a worker whose lease ran out (with tries left).
export function takeableEventWhere(now: Date): Prisma.AutomationEventWhereInput {
  return {
    OR: [
      { status: "PENDING", availableAt: { lte: now } },
      { status: "PROCESSING", leaseExpiresAt: { lt: now }, attempts: { lt: EVENT_MAX_ATTEMPTS } },
    ],
  };
}
