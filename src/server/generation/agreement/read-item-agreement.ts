import { z } from "zod";

const STORED = z.object({ agreementId: z.string().min(1).max(64) });

// The agreement somebody chose for a document of a batch (configuration.agreementId). Null for any other.
export function readItemAgreement(configuration: unknown): string | null {
  return STORED.safeParse(configuration).data?.agreementId ?? null;
}
