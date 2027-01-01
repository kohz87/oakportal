"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { decideCompanyScreening } from "@/server/screening/decide-company-screening";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export async function decideCompanyScreeningAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const text = (name: string) => String(formData.get(name) ?? "");
  try {
    const { companyId } = await decideCompanyScreening(await requireCtx(), { checkId: text("checkId"), decision: text("decision"), note: text("note") });
    revalidatePath("/companies/" + companyId);
  } catch (err) {
    return mapActionError(err);
  }
  return { ok: true };
}
