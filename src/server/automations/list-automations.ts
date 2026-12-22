import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { STATUS_LABEL, TRIGGER_WHEN } from "./automation-labels";
import type { AutomationActionName } from "./automation-kinds";
import { NEEDS_ATTENTION_RUN_WHERE } from "./needs-attention-where";
import { listAutomationsSchema } from "./schemas";

export interface AutomationListItem {
  id: string;
  name: string;
  description: string | null;
  trigger: string;
  triggerWhen: string;
  formId: string | null;
  formTitle: string | null;
  status: string;
  statusLabel: string;
  pausedReason: string | null;
  // The action types in order, so the card can show a chip for each.
  stepTypes: AutomationActionName[];
  lastRunAt: Date | null;
  // Runs waiting for a person.
  needsAttention: number;
}

// The automations for the list: live ones by default, the archived ones with filter "archived", the ones that are on, or the ones with runs needing
// attention. formId limits it to one form (the form page's card). Reads only.
export async function listAutomations(ctx: Ctx, input?: unknown): Promise<AutomationListItem[]> {
  await requirePermission(ctx, "automations", "read");
  const args = parseOrThrow(listAutomationsSchema, input ?? {});
  const filter = args.filter ?? "all";
  const scoped = getScopedDb(ctx);
  const rows = await scoped.automation.findMany({
    where: {
      // "Needs attention" includes archived ones: their runs still count on the badge and can still be dismissed.
      ...(filter === "archived" ? { deletedAt: { not: null } } : filter === "attention" ? {} : { deletedAt: null }),
      ...(filter === "on" ? { status: "ENABLED" as const } : {}),
      ...(args.formId ? { formId: args.formId } : {}),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, description: true, trigger: true, formId: true, status: true, pausedReason: true },
  });
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const formIds = [...new Set(rows.flatMap((row) => (row.formId ? [row.formId] : [])))];
  const [steps, forms, attention, lastRuns] = await Promise.all([
    scoped.automationStep.findMany({ where: { automationId: { in: ids } }, orderBy: { position: "asc" }, select: { automationId: true, actionType: true } }),
    formIds.length === 0 ? [] : scoped.form.findMany({ where: { id: { in: formIds } }, select: { id: true, title: true } }),
    scoped.automationRun.groupBy({ by: ["automationId"], where: { automationId: { in: ids }, ...NEEDS_ATTENTION_RUN_WHERE }, _count: { _all: true } }),
    scoped.automationRun.groupBy({ by: ["automationId"], where: { automationId: { in: ids } }, _max: { createdAt: true } }),
  ]);
  const titles = new Map(forms.map((form) => [form.id, form.title]));
  const waiting = new Map(attention.map((row) => [row.automationId, row._count._all]));
  const lastRun = new Map(lastRuns.map((row) => [row.automationId, row._max.createdAt]));
  const items: AutomationListItem[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    trigger: row.trigger,
    triggerWhen: TRIGGER_WHEN[row.trigger],
    formId: row.formId,
    formTitle: row.formId ? (titles.get(row.formId) ?? null) : null,
    status: row.status,
    statusLabel: STATUS_LABEL[row.status],
    pausedReason: row.pausedReason,
    stepTypes: steps.filter((step) => step.automationId === row.id).map((step) => step.actionType),
    lastRunAt: lastRun.get(row.id) ?? null,
    needsAttention: waiting.get(row.id) ?? 0,
  }));
  return filter === "attention" ? items.filter((item) => item.needsAttention > 0) : items;
}
