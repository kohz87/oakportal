import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { applyDefaultFeeLinesInTx } from "./apply-default-fee-lines-in-tx";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Copies the variant's default fee templates onto a client service as its fee lines. Runs inside the caller's
// transaction. A service that already has fee lines is left alone, so calling it twice does nothing the second time.
// Needs billing:create; the assign-service flow uses applyDefaultFeeLinesInTx instead (no extra check).
export async function applyDefaultFeeLines(
  tx: ScopedTx,
  ctx: Ctx,
  input: { clientServiceId: string },
): Promise<number> {
  await requirePermission(ctx, "billing", "create");
  return applyDefaultFeeLinesInTx(tx, ctx, input);
}
