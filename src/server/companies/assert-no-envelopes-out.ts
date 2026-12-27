import { endSentence } from "@/lib/labels/end-sentence";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";

// As many envelopes as the message names.
const MAX_NAMED = 5;

// Stops the deletion of a company while signers hold live links to its envelopes, and names them: somebody would go on signing for a company nobody sees any
// more. A person who may not read e-signing is told how many. An envelope past its expiry is not out.
export async function assertNoEnvelopesOut(tx: ScopedTx, ctx: Ctx, companyId: string): Promise<void> {
  const out = await tx.esigningEnvelope.findMany({
    where: { companyId, deletedAt: null, ...effectiveStatusWhere(["SENT", "IN_PROGRESS"], new Date()) } as never,
    orderBy: { createdAt: "asc" },
    select: { title: true },
  });
  if (out.length === 0) return;
  const what = "This company has " + countNoun(out.length, "envelope") + " out for signing";
  if (!(await hasPermission(ctx, "esigning", "read"))) throw new ConflictError(what + ". Ask somebody who works with e-signing to void " + (out.length === 1 ? "it" : "them") + ", or wait until all have signed.");
  const more = out.length > MAX_NAMED ? " and " + (out.length - MAX_NAMED) + " more" : "";
  throw new ConflictError(endSentence(what + ": " + out.slice(0, MAX_NAMED).map((one) => one.title).join(", ") + more) + " Void " + (out.length === 1 ? "it" : "them") + ", or wait until all have signed.");
}
