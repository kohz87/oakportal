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
import type { EditedQuestions } from "@/server/forms/asked/load-edited-questions";
import { REMOVED_QUESTIONS_TITLE } from "@/server/forms/asked/removed-questions-title";
import { MAYBE_EDITED_NOTE, QUESTION_EDITED_NOTE } from "@/server/forms/asked/wording-notes";
import { isAnswerable } from "@/server/forms/answerable-types";
import { isBlankAnswer } from "@/server/forms/is-blank-answer";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import type { RepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { walkAnswerItems } from "@/server/forms/repeat/walk-answer-items";
import { viewHiddenKeys } from "@/server/forms/rules/view-hidden-keys";

export interface ResponseAnswersCardProps {
  fields: FormField[];
  answers: Record<string, unknown>;
  /** The company name checks made when the response was sent, by question key. */
  nameChecks?: Record<string, NameCheckResultValue>;
  /** The questions that are no longer on the form: their answers come last, in a card of their own. */
  removed?: FormField[];
  /** For a response with no stored wording: what is known about later edits. */
  edited?: EditedQuestions;
}

// Every answer in question order, one card per form page (a page break starts a page; a repeat-group marker does not). ID numbers appear as their stored
// mask only. A form without page breaks gets one "Answers" card.
export function ResponseAnswersCard({ fields, answers, nameChecks = {}, removed = [], edited }: ResponseAnswersCardProps) {
  type Page = { label: string | null; asks: boolean; items: AnswerListItem[] };
  const noteOf = (key: string): string | undefined => (edited?.edited.has(key) && !isBlankAnswer(answers[key]) ? QUESTION_EDITED_NOTE : undefined);
  const withNotes = (data: RepeatEntries): RepeatEntries => ({ ...data, entries: data.entries.map((entry) => ({ ...entry, rows: entry.rows.map((row) => ({ ...row, note: noteOf(row.key) })) })) });
  // One answered question, read against the questions it stands among.
  const pairOf = (field: FormField, among: FormField[]): AnswerListItem => {
    const label = answerLabel(among, field.key);
    const text = answerDisplay(answers[field.key], field, among, answers);
    // What is on screen is what is copied; a drawn signature and a file list have nothing worth copying.
    const copyable = field.type !== "FILE_UPLOAD" && readSignatureImage(answers[field.key]) === null && !text.startsWith("data:image/");
    const note = noteOf(field.key);
    const value = (
      <span className="answer-line">
        <span className="answer-text">
          <ResponseAnswerValue field={field} value={answers[field.key]} fields={among} answers={answers} nameCheck={nameChecks[field.key]} />
          {note ? <span className="foot-note">{"\n" + note}</span> : null}
        </span>
        {copyable ? <AnswerCopyButton text={text} label={label} /> : null}
      </span>
    );
    return { kind: "pair", label, value };
  };
  const sections: Page[] = [{ label: null, asks: false, items: [] }];
  // A question hidden by its rule and left unanswered was not asked, so it does not make a page count.
  const hidden = viewHiddenKeys(fields, answers);
  // A repeating section is its entries as cards, in the place of its questions (see walkAnswerItems).
  for (const item of walkAnswerItems(fields, answers)) {
    const section = sections[sections.length - 1];
    if (item.kind === "repeat") {
      if (!section) continue;
      if (item.asks) section.asks = true;
      if (item.data.entries.length > 0) section.items.push({ kind: "repeat", data: withNotes(item.data) });
      continue;
    }
    const { field } = item;
    if (field.type === "PAGE_BREAK") {
      if (isPageBoundary(field)) sections.push({ label: field.label, asks: false, items: [] });
      continue;
    }
    if (!section || hidden.has(field.key) || !isAnswerable(field.type)) continue;
    const answered = answers[field.key] !== undefined && answers[field.key] !== null;
    section.asks = true;
    if (answered) section.items.push(pairOf(field, fields));
  }
  // Pages with no questions are not counted; a page nobody answered keeps its number.
  const shown = sections
    .filter((section) => section.asks)
    .map((section, index, pages) => ({ ...section, title: pageTitle(section.label, index + 1, pages.length) }))
    .filter((section) => section.items.length > 0);
  const gone: AnswerListItem[] = walkAnswerItems(removed, answers).flatMap((item): AnswerListItem[] => {
    if (item.kind === "repeat") return item.data.entries.length > 0 ? [{ kind: "repeat", data: item.data }] : [];
    return answers[item.field.key] === undefined || answers[item.field.key] === null ? [] : [pairOf(item.field, removed)];
  });
  if (shown.length === 0 && gone.length === 0) {
    return (
      <Card title="Answers">
        <p className="foot-note">No answers were given.</p>
      </Card>
    );
  }
  return (
    <>
      {edited?.maybeEdited ? <p className="foot-note">{MAYBE_EDITED_NOTE}</p> : null}
      {shown.map((section, index) => (
        <Card key={index} title={section.title}>
          <AnswerItemList items={section.items} />
        </Card>
      ))}
      {gone.length > 0 ? (
        <Card title={REMOVED_QUESTIONS_TITLE}>
          <AnswerItemList items={gone} />
        </Card>
      ) : null}
    </>
  );
}
