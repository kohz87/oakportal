import type { Ctx } from "@/lib/ctx/types";
import type { z } from "zod";
import type { paidUpCapitalSchema } from "./schemas";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { writeShareCapital } from "./write-share-capital";

export type PaidUpCapitalInput = z.output<typeof paidUpCapitalSchema>;

// Saves the single paid-up ordinary-share line that the company form edits. Unchanged values write nothing.
export async function writePaidUpCapital(tx: ScopedTx, ctx: Ctx, companyId: string, input: PaidUpCapitalInput) {
  const existing = input.shareCapitalId
    ? await tx.shareCapital.findFirst({ where: { id: input.shareCapitalId, companyId } })
    : null;
  if (
    existing &&
    existing.numberOfShares === input.numberOfShares &&
    existing.totalValueCents === input.totalValueCents &&
    existing.currency === input.currency &&
    existing.isPaidUp
  ) {
    return null;
  }
  return writeShareCapital(tx, ctx, companyId, input.shareCapitalId, {
    shareClass: existing?.shareClass ?? "ORDINARY",
    currency: input.currency,
    numberOfShares: input.numberOfShares,
    totalValueCents: input.totalValueCents,
    isPaidUp: true,
  });
}
