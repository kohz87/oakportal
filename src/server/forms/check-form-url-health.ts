import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface FormUrlHealthResult {
  formId: string;
  classification: "NOT_CHECKED";
  checkedAt: null;
}

// Stub: the link checker for URLs a form field points to is not built yet. It answers "not checked" and sends nothing.
export async function checkFormUrlHealth(ctx: Ctx, formId: string): Promise<FormUrlHealthResult> {
  await requirePermission(ctx, "forms", "read");
  return { formId, classification: "NOT_CHECKED", checkedAt: null };
}
