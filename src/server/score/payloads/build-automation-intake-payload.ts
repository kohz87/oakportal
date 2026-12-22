import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { fallbackIntakeTitle } from "@/server/intake/fallback-intake-title";
import { summarizeChanges } from "@/server/intake/summarize-changes";
import { appLink } from "../app-link";

// The intake item an automation's Hand to Score step names, as Score reads it: the same lines buildIntakePayload sends. It reads the item
// directly instead of through getIntakeItem, because that read settles stale claims and imports the applier registry, which automation code must
// not reach (no-client-send guard). Reads only, and it needs intake read like the person path.
export async function buildAutomationIntakePayload(ctx: Ctx, proposalId: string): Promise<TriggerPayload> {
  await requirePermission(ctx, "intake", "read");
  const scoped = getScopedDb(ctx);
  const row = await scoped.proposal.findFirst({
    where: { id: proposalId },
    select: { id: true, title: true, resource: true, sourceName: true, status: true, companyId: true, changes: true },
  });
  if (!row) throw new NotFoundError("Intake item not found.");
  const fieldCount = await scoped.proposalField.count({ where: { proposalId } });
  const company = row.companyId ? await scoped.company.findFirst({ where: { id: row.companyId }, select: { name: true } }) : null;
  const title = maskIdText(row.title ?? fallbackIntakeTitle(row.resource));
  const summary = fieldCount === 0 ? maskIdJson(summarizeChanges(row.changes)) : [];
  return {
    ref: company?.name ?? title,
    // Score maps ref to recordId for this kind (its report-back needs the id), so the title carries the company name.
    title: (company?.name ? company.name + ": " : "") + title,
    recordId: proposalId,
    link: appLink("/documents/intake"),
    details: ["From: " + maskIdText(row.sourceName), "Status: " + row.status, ...summary.map((line) => line.label + ": " + line.value)],
  };
}
