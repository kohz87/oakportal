import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { holdsOpenSignLine } from "@/lib/templates/signatures/holds-open-sign-line";
import { loadPrintedScopes } from "@/server/generation/agreement/load-printed-scopes";
import { findCompletedSigning } from "./find-completed-signing";
import { loadAgreementRow } from "./load-agreement-row";
import { toAgreementView, type AgreementItemView, type AgreementView } from "./to-agreement-view";

// letterSigned: a completed envelope holds the draft's letter (joined after its last unlock), the same test activation makes. False once no longer a draft. hasSignLine: the scope of work has a
// line to sign or fill in that gets no signature field (holds-open-sign-line.ts).
export type LoadedAgreementView = Omit<AgreementView, "items"> & { items: (AgreementItemView & { hasSignLine: boolean })[]; letterSigned: boolean };

// The agreement as the detail screen and the company card read it.
export async function loadAgreement(ctx: Ctx, agreementId: string): Promise<LoadedAgreementView> {
  await requirePermission(ctx, "billing", "read");
  const row = await loadAgreementRow(ctx, agreementId);
  if (!row) throw new NotFoundError("Agreement not found.");
  const letterSigned = row.status === "DRAFT" && (await findCompletedSigning(ctx, row.generatedDocumentId)) !== null;
  const view = toAgreementView(row);
  // A copy that is only a notice for a Word file says nothing about the lines in the file, which is what prints.
  const printed = await loadPrintedScopes(ctx, row.items);
  return { ...view, items: view.items.map((item) => ({ ...item, hasSignLine: holdsOpenSignLine(printed(item.id)) })), letterSigned };
}
