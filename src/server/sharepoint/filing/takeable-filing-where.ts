import type { Prisma } from "@/generated/prisma/client";

// Filings a worker may take at this moment: waiting, due for another try, or held by a worker whose lease ran out (it died).
export function takeableFilingWhere(now: Date): Prisma.EsigningSharePointFilingWhereInput {
  return {
    OR: [
      { status: { in: ["PENDING", "FAILED_RETRYABLE"] }, availableAt: { lte: now } },
      { status: "PROCESSING", leaseExpiresAt: { lt: now } },
    ],
  };
}
