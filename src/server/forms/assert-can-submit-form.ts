import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";

// A public respondent submits through a client-link ctx whose link is this form. Staff submitting a test response
// need forms:create instead.
export async function assertCanSubmitForm(ctx: Ctx, formId: string): Promise<void> {
  if (ctx.channel === "client-link") {
    if (ctx.linkId !== formId) throw new PermissionError("This link cannot submit this form.");
    return;
  }
  await requirePermission(ctx, "forms", "create");
}
