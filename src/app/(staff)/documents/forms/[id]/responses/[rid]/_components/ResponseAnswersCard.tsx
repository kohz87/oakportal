import { Card, KeyValue } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";

export interface ResponseAnswersCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
}

// Every answer in question order, one card per form section (a page break starts a section). ID numbers appear as
// their stored mask only. A form without sections gets one "Answers" card.
export function ResponseAnswersCard({ fields, answers }: ResponseAnswersCardProps) {
  const sections: { title: string; fields: FormField[] }[] = [{ title: "Answers", fields: [] }];
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") {
      sections.push({ title: field.label ?? "Next page", fields: [] });
      continue;
    }
    if (answers[field.key] !== undefined && answers[field.key] !== null) sections[sections.length - 1]?.fields.push(field);
  }
  const shown = sections.filter((section) => section.fields.length > 0);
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
          <KeyValue pairs={section.fields.map((field) => [answerLabel(fields, field.key), answerDisplay(answers[field.key])] as const)} />
        </Card>
      ))}
    </>
  );
}
