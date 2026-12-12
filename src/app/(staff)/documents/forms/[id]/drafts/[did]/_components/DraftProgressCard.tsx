import { Card, ListRow, ProgressBar } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { pageTitle } from "../../../../_lib/page-title";
import { sectionLabel } from "../../../../_lib/section-label";
import { isAnsweredValue } from "../_lib/is-answered-value";
import { isAnswerable } from "@/server/forms/answerable-types";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { viewHiddenKeys } from "@/server/forms/rules/view-hidden-keys";

export interface DraftProgressCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
  progress: number;
}

// Progress per step (a page break starts a step; a repeat-group marker does not) with a bar and a percentage, as the mockup shows it.
export function DraftProgressCard({ fields, answers }: DraftProgressCardProps) {
  const steps: { label: string | null; total: number; done: number }[] = [{ label: null, total: 0, done: 0 }];
  const hidden = viewHiddenKeys(fields, answers);
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") {
      if (isPageBoundary(field)) steps.push({ label: field.label, total: 0, done: 0 });
      continue;
    }
    if (!isAnswerable(field.type) || hidden.has(field.key)) continue;
    const step = steps[steps.length - 1];
    if (!step) continue;
    step.total += 1;
    if (isAnsweredValue(answers[field.key])) step.done += 1;
  }
  const shown = steps
    .map((step, index) => ({ ...step, leading: index === 0 }))
    .filter((step) => step.total > 0)
    // Numbered after the empty ones are gone, so a form that starts with a break still begins at "Page 1".
    .map((step, index, pages) => ({
      ...step,
      title: step.leading || (pages.length === 1 && !sectionLabel(step.label)) ? "Your answers" : pageTitle(step.label, index + 1, pages.length),
    }));
  return (
    <Card title="Progress">
      <div className="list">
        {shown.map((step, index) => {
          const pct = Math.round((step.done / step.total) * 100);
          return (
            <ListRow
              key={index}
              title={step.title}
              subtitle={pct === 100 ? "Complete" : pct > 0 ? "Started" : "Not started"}
              right={
                <span className="frm-step-bar">
                  <ProgressBar value={pct} label={step.title} className="frm-progress-bar" />
                  {pct + "%"}
                </span>
              }
            />
          );
        })}
      </div>
    </Card>
  );
}
