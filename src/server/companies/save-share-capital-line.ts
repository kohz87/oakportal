import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { shareCapitalLineSchema } from "./schemas";
import { writeShareCapital } from "./write-share-capital";

// Saves the shares and the amount of ONE share capital line, by id (companies:update, audited as SHARE_CAPITAL_SAVED). The line keeps its
// class, currency, paid-up and treasury flags. Unchanged numbers write nothing (null). Without an id the company must have no lines at
// all: then one SGD ordinary paid-up line is created, so no path can add a second line next to existing capital.
export async function saveShareCapitalLine(ctx: Ctx, input: unknown) {
  const { companyId, shareCapitalId, numberOfShares, totalValueCents } = parseOrThrow(shareCapitalLineSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
    if (!shareCapitalId) {
      if ((await tx.shareCapital.count({ where: { companyId } })) > 0) {
        throw new ValidationError("This company already has share capital lines. Edit one of them.");
      }
      return writeShareCapital(tx, ctx, companyId, null, {
        shareClass: "ORDINARY",
        currency: "SGD",
        numberOfShares,
        totalValueCents,
        isPaidUp: true,
      });
    }
    const line = await tx.shareCapital.findFirst({ where: { id: shareCapitalId, companyId } });
    if (!line) throw new NotFoundError("Share capital line not found.");
    if (line.numberOfShares === numberOfShares && line.totalValueCents === totalValueCents) return null;
    return writeShareCapital(tx, ctx, companyId, line.id, {
      shareClass: line.shareClass,
      currency: line.currency,
      numberOfShares,
      totalValueCents,
      isPaidUp: line.isPaidUp,
      isTreasury: line.isTreasury,
    });
  });
}
