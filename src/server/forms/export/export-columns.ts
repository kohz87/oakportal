import type { FormField } from "@/generated/prisma/client";
import { isBlankAnswer } from "@/server/forms/is-blank-answer";
import { isAnswerable } from "@/server/forms/answerable-types";
import type { ResponseQuestions } from "@/server/forms/asked/response-questions";
import { sameWording } from "@/server/forms/asked/same-wording";
import { answerColumnsFor } from "@/server/forms/responses/answer-columns";

export interface ExportColumn {
  key: string;
  /** The heading of the column. */
  label: string;
  /** The wording a response must have been asked for its answer to stand in this column. */
  asked: string | null;
  /** A question that is no longer on the form. */
  removed: boolean;
}

// The question columns of an export: today's questions in form order, each followed by a column for every other wording that exported
// responses answered it under, then the questions no longer on the form. So a heading is true of every answer below it, and no answer is
// left out. A column beyond today's questions appears only when an exported response holds an answer for it. Labels are unique ("(2)", "(3)").
export function exportColumns(today: readonly FormField[], responses: readonly { questions: ResponseQuestions; answers: Record<string, unknown> }[] = []): ExportColumn[] {
  const others = new Map<string, ExportColumn[]>();
  const gone: ExportColumn[] = [];
  const todayLabel = new Map(today.map((field) => [field.key, field.label]));
  const note = (list: ExportColumn[], field: FormField, removed: boolean, suffix: string) => {
    if (list.some((column) => column.key === field.key && sameWording(column.asked, field.label))) return;
    list.push({ key: field.key, label: ((field.label ?? "").trim() || field.key) + suffix, asked: field.label, removed });
  };
  for (const { questions, answers } of responses) {
    const answered = (field: FormField) => field.type !== "HIDDEN" && isAnswerable(field.type) && !isBlankAnswer(answers[field.key]);
    for (const field of questions.fields) {
      if (!answered(field) || !todayLabel.has(field.key) || sameWording(field.label, todayLabel.get(field.key) ?? null)) continue;
      const list = others.get(field.key) ?? [];
      others.set(field.key, list);
      note(list, field, false, " (earlier wording)");
    }
    for (const field of questions.removed) if (answered(field)) note(gone, field, true, " (no longer on the form)");
  }
  const columns = answerColumnsFor(today, { summaryFieldKeys: [], columnOrder: [] }).flatMap(({ key, label }): ExportColumn[] => [
    { key, label, asked: todayLabel.get(key) ?? null, removed: false },
    ...(others.get(key) ?? []),
  ]);
  const taken = new Set<string>();
  return [...columns, ...gone].map((column) => {
    let label = column.label;
    for (let n = 2; taken.has(label); n++) label = column.label + " (" + n + ")";
    taken.add(label);
    return { ...column, label };
  });
}
