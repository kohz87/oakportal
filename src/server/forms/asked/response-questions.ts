import type { FormField } from "@/generated/prisma/client";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { isAnswerable } from "@/server/forms/answerable-types";
import { isBlankAnswer } from "@/server/forms/is-blank-answer";
import { headingsWithNothingUnder } from "@/server/forms/pdf/headings-with-nothing-under";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { applyAskedQuestion } from "./apply-asked-question";
import { leftoverQuestion } from "./leftover-question";
import { readAskedQuestions } from "./read-asked-questions";

export interface ResponseQuestions {
  /** The questions as this response was asked them, in the order asked. Those still on the form. */
  fields: FormField[];
  /** The questions that are no longer on the form. One from a repeating section stands between that section's markers. */
  removed: FormField[];
  /** The keys of the removed questions with no stored wording: named after the answer key, their type read from the answer. */
  leftovers: ReadonlySet<string>;
  /** A question may have been edited while the person was filling in the form, so they may not have seen the wording stored. */
  maybeReworded: boolean;
  /** False for a response from before the wording was kept: fields are then today's questions. */
  wordingKept: boolean;
}

// The one reader of what a response was asked. Every place that shows a response (page, PDF, list, export, notices, automations) takes its
// questions from here, never from the form alone. today is the form's questions now, in order, with the choices of their lists filled in.
// Every answer that holds something belongs to a question of fields or of removed, whatever happened to the form. An information block or a
// hidden question that now has the key of a removed question does not stand in for it.
export function responseQuestions(input: {
  today: readonly FormField[];
  asked: unknown;
  answers: unknown;
  /** The question keys the files of the response were sent for. */
  fileKeys?: readonly (string | null)[];
}): ResponseQuestions {
  const answers: Record<string, unknown> = input.answers !== null && typeof input.answers === "object" && !Array.isArray(input.answers) ? (input.answers as Record<string, unknown>) : {};
  const todayByKey = new Map(input.today.map((field) => [field.key, field]));
  const stored = readAskedQuestions(input.asked);
  // Today's question of a key, when it is one that could have been asked.
  const askedToday = (key: string, type: string): FormField | null => {
    const now = todayByKey.get(key);
    return now && (!isAnswerable(type as FormField["type"]) || (isAnswerable(now.type) && (now.type !== "HIDDEN" || type === "HIDDEN"))) ? now : null;
  };
  const all = stored === null ? [...input.today] : stored.map((asked) => applyAskedQuestion(asked, askedToday(asked.key, asked.type)));
  const isGone = (field: FormField): boolean => isAnswerable(field.type) && askedToday(field.key, field.type) === null;
  let fields: FormField[] = [];
  const removed: FormField[] = [];
  const sections = new Map(readRepeatSections(all).map((section) => [section.startIndex, section]));
  for (let index = 0; index < all.length; index++) {
    const field = all[index]!;
    const section = sections.get(index);
    if (!section) {
      (isGone(field) ? removed : fields).push(field);
      continue;
    }
    // The questions of a section that are gone keep its markers, so each entry still shows as its own card.
    const end = section.end ?? applyAskedQuestion({ key: section.start.key + ":end", type: "PAGE_BREAK", label: null, inputType: "repeat_end" }, null);
    const gone = section.fields.filter(isGone);
    if (gone.length > 0) removed.push(section.start, ...gone, end);
    if (gone.length === 0 || section.fields.some((member) => isAnswerable(member.type) && !isGone(member))) {
      fields.push(...all.slice(index, section.endIndex).filter((member) => !isGone(member)), ...(section.end || gone.length === 0 ? [] : [end]));
    }
    index = section.endIndex - 1;
  }
  if (removed.length > 0) {
    // A heading goes with its questions when every one of them is gone.
    const goneKeys = new Set(removed.map((field) => field.key));
    const bare = headingsWithNothingUnder(all, (field) => goneKeys.has(field.key));
    fields = fields.filter((field) => !bare.has(field.key));
  }
  const known = new Set(all.flatMap((field) => (isAnswerable(field.type) ? [field.key] : [])));
  const fileKeys = new Set(input.fileKeys ?? []);
  const leftovers = new Set<string>();
  for (const [key, value] of Object.entries(answers)) {
    if (known.has(key) || isBlankAnswer(value)) continue;
    const now = todayByKey.get(key);
    if (now && isAnswerable(now.type)) {
      fields.push(now);
      continue;
    }
    removed.push(leftoverQuestion(key, value, fileKeys.has(key)));
    leftovers.add(key);
  }
  return { fields, removed, leftovers, maybeReworded: asJsonRecord(input.asked).maybeReworded === true, wordingKept: stored !== null };
}
