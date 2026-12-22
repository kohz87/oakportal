import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { STATUS_LABEL } from "./automation-labels";
import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";
import { loadAutomation } from "./load-automation";
import { readAutomationSteps } from "./read-automation-steps";
import { automationIdSchema } from "./schemas";

export interface AutomationDetail {
  id: string;
  name: string;
  description: string | null;
  trigger: AutomationTriggerName;
  formId: string | null;
  formTitle: string | null;
  status: string;
  statusLabel: string;
  pausedReason: string | null;
  revision: number;
  enabledAt: Date | null;
  conditions: unknown;
  steps: { id: string; position: number; actionType: AutomationActionName; config: unknown }[];
}

// One automation for its builder page, archived ones included (they are shown read-only). Reads only.
export async function getAutomation(ctx: Ctx, input: unknown): Promise<AutomationDetail> {
  await requirePermission(ctx, "automations", "read");
  const { automationId } = parseOrThrow(automationIdSchema, input);
  const row = await loadAutomation(ctx, automationId, { includeArchived: true });
  const [steps, form] = await Promise.all([
    readAutomationSteps(ctx, automationId),
    row.formId ? getScopedDb(ctx).form.findFirst({ where: { id: row.formId }, select: { title: true } }) : null,
  ]);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    trigger: row.trigger,
    formId: row.formId,
    formTitle: form?.title ?? null,
    status: row.status,
    statusLabel: STATUS_LABEL[row.status],
    pausedReason: row.pausedReason,
    revision: row.revision,
    enabledAt: row.enabledAt,
    conditions: row.conditions,
    steps: steps.map((step) => ({ id: step.id, position: step.position, actionType: step.actionType, config: step.config })),
  };
}
