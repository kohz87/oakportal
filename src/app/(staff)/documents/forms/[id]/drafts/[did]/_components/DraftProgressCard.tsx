import { Card, ListRow, ProgressBar } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { isAnsweredValue } from "../_lib/is-answered-value";
import { isAnswerable } from "@/server/forms/answerable-types";

export interface DraftProgressCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
  progress: number;
}

// Progress per step (a page break starts a step) with a bar and a percentage, as the mockup shows it.
export function DraftProgressCard({ fields, answers }: DraftProgressCardProps) {
  const steps: { title: string; total: number; done: number }[] = [{ title: "Your answers", total: 0, done: 0 }];
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") {
      steps.push({ title: field.label ?? "Next page", total: 0, done: 0 });
      continue;
    }
    if (!isAnswerable(field.type)) continue;
    const step = steps[steps.length - 1];
    if (!step) continue;
    step.total += 1;
    if (isAnsweredValue(answers[field.key])) step.done += 1;
  }
  const shown = steps.filter((step) => step.total > 0);
  return (
    <Card title="Progress">
      <div className="list">
        {shown.map((step) => {
          const pct = Math.round((step.done / step.total) * 100);
          return (
            <ListRow
              key={step.title}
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
