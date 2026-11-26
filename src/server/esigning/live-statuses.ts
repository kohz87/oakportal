import type { EsigningEnvelopeStatus } from "@/generated/prisma/enums";

// Statuses in which signers hold live links.
export const LIVE_STATUSES: EsigningEnvelopeStatus[] = ["SENT", "IN_PROGRESS"];
