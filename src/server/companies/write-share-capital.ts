import { writeAudit } from "@/lib/audit/write-audit";
import { codeInSentence } from "@/lib/labels/code-in-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import type { z } from "zod";
import { auditJson } from "./audit-json";
import type { upsertShareCapitalSchema } from "./schemas";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toPlain } from "./to-plain";

export type ShareCapitalFields = Omit<z.output<typeof upsertShareCapitalSchema>, "companyId" | "shareCapitalId">;

// Creates a share capital line, or updates one when shareCapitalId is given, inside the caller's transaction.
// The company's paid-up capital total is refreshed from its paid-up, non-treasury lines in the same currency.
export async function writeShareCapital(
  tx: ScopedTx,
  ctx: Ctx,
  companyId: string,
  shareCapitalId: string | null | undefined,
  fields: ShareCapitalFields,
) {
  const before = shareCapitalId ? await tx.shareCapital.findFirst({ where: { id: shareCapitalId, companyId } }) : null;
  if (shareCapitalId && !before) throw new NotFoundError("Share capital line not found.");
  const after = before
    ? await tx.shareCapital.update({ where: { id: before.id }, data: fields })
    : await tx.shareCapital.create({ data: { ...fields, companyId, workspaceId: ctx.workspaceId } });
  const lines = await tx.shareCapital.findMany({
    where: { companyId, isPaidUp: true, isTreasury: false, currency: after.currency },
    select: { totalValueCents: true },
  });
  const paidUpCapitalCents = lines.reduce((sum, line) => sum + line.totalValueCents, BigInt(0));
  await tx.company.update({
    where: { id: companyId },
    data: { paidUpCapitalCents, paidUpCapitalCurrency: after.currency },
  });
  await writeAudit(tx, ctx, {
    action: "SHARE_CAPITAL_SAVED",
    resource: "companies",
    resourceId: companyId,
    summary: "Saved share capital (" + codeInSentence(after.shareClass) + ")",
    before: before ? auditJson(before) : undefined,
    after: auditJson(after),
  });
  return { before, after: toPlain(after) };
}
