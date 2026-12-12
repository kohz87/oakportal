import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findCompletedSigning } from "./find-completed-signing";
import { loadAgreementRow } from "./load-agreement-row";
import { toAgreementView, type AgreementView } from "./to-agreement-view";

// letterSigned: a completed envelope holds the draft's letter (joined after its last unlock), the same test activation makes. False once no longer a draft.
export type LoadedAgreementView = AgreementView & { letterSigned: boolean };

// The agreement as the detail screen and the company card read it.
export async function loadAgreement(ctx: Ctx, agreementId: string): Promise<LoadedAgreementView> {
  await requirePermission(ctx, "billing", "read");
  const row = await loadAgreementRow(ctx, agreementId);
  if (!row) throw new NotFoundError("Agreement not found.");
  const letterSigned = row.status === "DRAFT" && (await findCompletedSigning(ctx, row.generatedDocumentId)) !== null;
  return { ...toAgreementView(row), letterSigned };
}
