import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { FirstStep } from "./first-step";

// The set-up list for a brand-new firm: null as soon as the firm has a company, or when the viewer can open none of the steps.
// Each step shows only to people who can open its screen. It counts rows only (never counting deleted or archived ones); it shows
// nothing about any client.
export async function loadFirstSteps(ctx: Ctx): Promise<FirstStep[] | null> {
  const [canAddCompany, canCatalog, canRules, canCalendar, canPipelines, canTemplates] = await Promise.all([
    hasPermission(ctx, "companies", "create"),
    hasPermission(ctx, "catalog", "read"),
    hasPermission(ctx, "rules", "read"),
    hasPermission(ctx, "calendar", "read"),
    hasPermission(ctx, "pipelines", "read"),
    hasPermission(ctx, "templates", "read"),
  ]);
  if (!(canAddCompany || canCatalog || canRules || canCalendar || canPipelines || canTemplates)) return null;
  const scoped = getScopedDb(ctx);
  const [companies, families, rules, calendars, pipelines, templates] = await Promise.all([
    scoped.company.count({ where: { deletedAt: null } }),
    canCatalog ? scoped.serviceFamily.count({ where: { deletedAt: null } }) : 0,
    canRules ? scoped.deadlineRule.count({ where: { archivedAt: null } }) : 0,
    canCalendar ? scoped.businessCalendar.count({ where: { archivedAt: null } }) : 0,
    canPipelines ? scoped.taskPipeline.count({ where: { deletedAt: null } }) : 0,
    canTemplates ? scoped.documentTemplate.count({ where: { deletedAt: null } }) : 0,
  ]);
  if (companies > 0) return null;
  const steps: { show: boolean; step: FirstStep }[] = [
    { show: canAddCompany, step: { label: "Add your first company", hint: "Type it in, or upload a BizFile.", href: "/companies/new", done: false } },
    { show: canCatalog, step: { label: "Service catalogue", hint: "The services your firm offers.", href: "/setup/catalog", done: families > 0 } },
    { show: canRules, step: { label: "Deadline rules", hint: "How filing dates are worked out.", href: "/setup/rules", done: rules > 0 } },
    { show: canCalendar, step: { label: "Business calendar", hint: "Public holidays for due dates.", href: "/setup/calendar", done: calendars > 0 } },
    { show: canPipelines, step: { label: "Pipelines", hint: "The stages your tasks move through.", href: "/pipelines", done: pipelines > 0 } },
    { show: canTemplates, step: { label: "Document templates", hint: "Word templates for generated documents.", href: "/setup/templates", done: templates > 0 } },
  ];
  return steps.filter((entry) => entry.show).map((entry) => entry.step);
}
