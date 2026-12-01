import { Card, KeyValue } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";
import { pageTitle } from "../../../../_lib/page-title";

export interface ResponseAnswersCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
}

// Every answer in question order, one card per form page (a page break starts a page). ID numbers appear as their stored
// mask only. A form without page breaks gets one "Answers" card.
export function ResponseAnswersCard({ fields, answers }: ResponseAnswersCardProps) {
  const sections: { label: string | null; fields: FormField[] }[] = [{ label: null, fields: [] }];
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") {
      sections.push({ label: field.label, fields: [] });
      continue;
    }
    if (answers[field.key] !== undefined && answers[field.key] !== null) sections[sections.length - 1]?.fields.push(field);
  }
  const shown = sections
    .map((section, index) => ({ ...section, title: pageTitle(index === 0 ? null : section.label, index + 1, sections.length) }))
    .filter((section) => section.fields.length > 0);
  if (shown.length === 0) {
    return (
      <Card title="Answers">
        <p className="foot-note">No answers were given.</p>
      </Card>
    );
  }
  return (
    <>
      {shown.map((section) => (
        <Card key={section.title} title={section.title}>
          <KeyValue pairs={section.fields.map((field) => [answerLabel(fields, field.key), answerDisplay(answers[field.key], field, fields)] as const)} />
        </Card>
      ))}
    </>
  );
}
