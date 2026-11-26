import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadAgreementRow } from "./load-agreement-row";
import { toAgreementView, type AgreementView } from "./to-agreement-view";

// The agreement as the detail screen and the company card read it.
export async function loadAgreement(ctx: Ctx, agreementId: string): Promise<AgreementView> {
  await requirePermission(ctx, "billing", "read");
  const row = await loadAgreementRow(ctx, agreementId);
  if (!row) throw new NotFoundError("Agreement not found.");
  return toAgreementView(row);
}
