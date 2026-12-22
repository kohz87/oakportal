import { Card } from "@/components/ui";
import type { FormField } from "@/generated/prisma/client";
import { AnswerItemList, type AnswerListItem } from "../../../../_components/AnswerItemList";
import { ResponseAnswerValue } from "../../../../_components/ResponseAnswerValue";
import { answerDisplay } from "../../../../_lib/answer-display";
import { answerLabel } from "../../../../_lib/answer-label";
import { pageTitle } from "../../../../_lib/page-title";
import { AnswerCopyButton } from "./AnswerCopyButton";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { isAnswerable } from "@/server/forms/answerable-types";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { walkAnswerItems } from "@/server/forms/repeat/walk-answer-items";
import { viewHiddenKeys } from "@/server/forms/rules/view-hidden-keys";

export interface ResponseAnswersCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
  /** The company name checks made when the response was sent, by question key. */
  nameChecks?: Record<string, NameCheckResultValue>;
}

// Every answer in question order, one card per form page (a page break starts a page; a repeat-group marker does not). ID numbers appear as their stored
// mask only. A form without page breaks gets one "Answers" card.
export function ResponseAnswersCard({ fields, answers, nameChecks = {} }: ResponseAnswersCardProps) {
  type Page = { label: string | null; asks: boolean; items: AnswerListItem[] };
  const sections: Page[] = [{ label: null, asks: false, items: [] }];
  // A question hidden by its rule and left unanswered was not asked, so it does not make a page count.
  const hidden = viewHiddenKeys(fields, answers);
  // A repeating section is its entries as cards, in the place of its questions (see walkAnswerItems).
  for (const item of walkAnswerItems(fields, answers)) {
    const section = sections[sections.length - 1];
    if (item.kind === "repeat") {
      if (!section) continue;
      if (item.asks) section.asks = true;
      if (item.data.entries.length > 0) section.items.push({ kind: "repeat", data: item.data });
      continue;
    }
    const { field } = item;
    if (field.type === "PAGE_BREAK") {
      if (isPageBoundary(field)) sections.push({ label: field.label, asks: false, items: [] });
      continue;
    }
    if (!section || hidden.has(field.key)) continue;
    const answered = answers[field.key] !== undefined && answers[field.key] !== null;
    if (answered || isAnswerable(field.type)) section.asks = true;
    if (answered) {
      const label = answerLabel(fields, field.key);
      const text = answerDisplay(answers[field.key], field, fields, answers);
      // What is on screen is what is copied; a drawn signature and a file list have nothing worth copying.
      const copyable = field.type !== "FILE_UPLOAD" && readSignatureImage(answers[field.key]) === null && !text.startsWith("data:image/");
      const value = (
        <span className="answer-line">
          <span className="answer-text">
            <ResponseAnswerValue field={field} value={answers[field.key]} fields={fields} answers={answers} nameCheck={nameChecks[field.key]} />
          </span>
          {copyable ? <AnswerCopyButton text={text} label={label} /> : null}
        </span>
      );
      section.items.push({ kind: "pair", label, value });
    }
  }
  // Pages with no questions are not counted; a page nobody answered keeps its number.
  const shown = sections
    .filter((section) => section.asks)
    .map((section, index, pages) => ({ ...section, title: pageTitle(section.label, index + 1, pages.length) }))
    .filter((section) => section.items.length > 0);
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
          <AnswerItemList items={section.items} />
        </Card>
      ))}
    </>
  );
}
