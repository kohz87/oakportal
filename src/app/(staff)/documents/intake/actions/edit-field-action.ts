"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { editBizfileCompanyField } from "@/server/intake/edit-bizfile-company-field";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Corrects one detail of a new company read from a BizFile. Nothing is created until Create company is pressed.
export async function editFieldAction(fieldId: string, value: string): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    await editBizfileCompanyField(ctx, { fieldId, value });
  } catch (err) {
    return toIntakeActionResult(err);
  }
  revalidateIntake();
  return { ok: true };
}
