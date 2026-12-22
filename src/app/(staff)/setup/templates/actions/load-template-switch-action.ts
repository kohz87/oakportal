"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { actionErrorState } from "../../_lib/action-error-state";

// What the switch dialog shows: what turning the template on or off changes now.
export async function loadTemplateSwitchAction(templateId: string): Promise<{ plan: TemplateSwitchPlan } | { error: string }> {
  try {
    return { plan: (await planTemplateSwitch(await requireCtx(), templateId)).plan };
  } catch (err) {
    return { error: actionErrorState(err).error ?? "This could not be opened. Try again." };
  }
}
