import { Card, KeyValue } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";
import { pageTitle } from "../../../../_lib/page-title";
import { isAnswerable } from "@/server/forms/answerable-types";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { viewHiddenKeys } from "@/server/forms/rules/view-hidden-keys";

export interface ResponseAnswersCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
}

// Every answer in question order, one card per form page (a page break starts a page; a repeat-group marker does not). ID numbers appear as their stored
// mask only. A form without page breaks gets one "Answers" card.
export function ResponseAnswersCard({ fields, answers }: ResponseAnswersCardProps) {
  const sections: { label: string | null; asks: boolean; fields: FormField[] }[] = [{ label: null, asks: false, fields: [] }];
  // A question hidden by its rule and left unanswered was not asked, so it does not make a page count.
  const hidden = viewHiddenKeys(fields, answers);
  for (const field of fields) {
    if (field.type === "PAGE_BREAK") {
      if (isPageBoundary(field)) sections.push({ label: field.label, asks: false, fields: [] });
      continue;
    }
    const section = sections[sections.length - 1];
    if (!section || hidden.has(field.key)) continue;
    const answered = answers[field.key] !== undefined && answers[field.key] !== null;
    if (answered || isAnswerable(field.type)) section.asks = true;
    if (answered) section.fields.push(field);
  }
  // Pages with no questions are not counted; a page nobody answered keeps its number.
  const shown = sections
    .filter((section) => section.asks)
    .map((section, index, pages) => ({ ...section, title: pageTitle(section.label, index + 1, pages.length) }))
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
      {shown.map((section, index) => (
        <Card key={index} title={section.title}>
          <KeyValue pairs={section.fields.map((field) => [answerLabel(fields, field.key), answerDisplay(answers[field.key], field, fields)] as const)} />
        </Card>
      ))}
    </>
  );
}
