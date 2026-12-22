import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { AutomationTriggerName } from "./automation-kinds";

// Problems with the trigger and the form: no form chosen, or the form is in the recycle bin.
export async function problemsForForm(ctx: Ctx, trigger: AutomationTriggerName, formId: string | null): Promise<string[]> {
  if (trigger !== "FORM_SUBMITTED") return [];
  if (formId === null) return ["Choose the form this automation is for."];
  const form = await getScopedDb(ctx).form.findFirst({ where: { id: formId }, select: { deletedAt: true } });
  if (!form || form.deletedAt !== null) return ["The form is no longer there. Choose another form."];
  return [];
}
