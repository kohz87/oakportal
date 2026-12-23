import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";

// The id of the envelope that takes one company's documents of a batch. It follows from the two, so there can never be a second one.
export function batchEnvelopeId(ctx: Ctx, batchId: string, companyId: string): string {
  return "e" + createHash("sha256").update(["envelope", ctx.workspaceId, batchId, companyId].join("|")).digest("hex").slice(0, 24);
}
