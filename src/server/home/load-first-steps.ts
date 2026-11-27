import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FirstStep } from "./first-step";

// The set-up list for a brand-new firm: null as soon as the firm has a company, so the list only ever greets an empty install.
// It counts rows only; it shows nothing about any client.
export async function loadFirstSteps(ctx: Ctx): Promise<FirstStep[] | null> {
  const scoped = getScopedDb(ctx);
  const [companies, families, rules, calendars, pipelines, templates] = await Promise.all([
    scoped.company.count({}),
    scoped.serviceFamily.count({}),
    scoped.deadlineRule.count({}),
    scoped.businessCalendar.count({}),
    scoped.taskPipeline.count({ where: { deletedAt: null } }),
    scoped.documentTemplate.count({}),
  ]);
  if (companies > 0) return null;
  return [
    { label: "Add your first company", hint: "Type it in, or upload a BizFile.", href: "/companies/new", done: false },
    { label: "Service catalogue", hint: "The services your firm offers.", href: "/setup/catalog", done: families > 0 },
    { label: "Deadline rules", hint: "How filing dates are worked out.", href: "/setup/rules", done: rules > 0 },
    { label: "Business calendar", hint: "Public holidays for due dates.", href: "/setup/calendar", done: calendars > 0 },
    { label: "Pipelines", hint: "The stages your tasks move through.", href: "/pipelines", done: pipelines > 0 },
    { label: "Document templates", hint: "Word templates for generated documents.", href: "/setup/templates", done: templates > 0 },
  ];
}
