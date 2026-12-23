import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import { isPageOnlyValue } from "@/lib/live-doc/is-page-only-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { copyOwner } from "@/lib/live-doc/people/copy-owner";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import { sameJson } from "@/lib/live-doc/same-json";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { answerFromValues, type PickedAnswer } from "./answer-from-values";
import type { DocumentAt } from "./document-at";
import { listTag } from "./list-tag";
import { ownAnswers } from "./own-answers";
import { putCompanyAnswer } from "./put-company-answer";
import { setOwnAnswer } from "./set-own-answer";
import { setPersonAnswer } from "./set-person-answer";
import { setSectionTick } from "./set-section-tick";
import type { WizardState } from "./wizard-types";

export type SpreadWith = {
  // The batch's shared questions, and those each company answers for itself.
  shared: readonly FieldSpec[];
  questions: readonly CompanyQuestion[];
  lists: readonly PersonQuestionSection[];
  // The picks made so far with the values they gave, newest last.
  picks: readonly PickedAnswer[];
};

// Writes what somebody changed in one document, by box, on the page or with Undo, into the answers of the batch, from which every document is made. before and
// after are the document's values. A question goes to this document only when it has an answer of its own there. Wording is no answer and is not looked at, and
// neither is a value that belongs to the page alone (isPageOnlyValue).
export function spreadChange(start: WizardState, at: DocumentAt, before: LiveState, after: LiveState, known: SpreadWith): WizardState {
  let state = start;
  const { companyId, templateId } = at;
  const changed = (key: string) => {
    const [was, now] = [before.fields[key], after.fields[key]];
    return was !== undefined && now !== undefined && (was.value !== now.value || was.source !== now.source || was.idKey !== now.idKey);
  };
  for (const question of known.questions) {
    if (!Object.hasOwn(after.fields, question.key)) continue;
    const keys = [question.key, ...(question.type === "person" ? question.details.map((detail) => detail.key) : [])];
    if (keys.some((key) => changed(key) && !isPageOnlyValue(key, after.fields[key]!))) state = putCompanyAnswer(state, at, question.key, answerFromValues(question, after, known.picks));
  }
  for (const key of after.fieldOrder.filter(changed)) {
    const field = after.fields[key]!;
    if (recordFieldType(key) !== null) {
      const typed = !isPageOnlyValue(key, field) && (field.source === "person" || field.source === "batch");
      // Back to the record's value: where this document has an answer of its own it keeps one, or it would follow the others' instead.
      const mine = Object.hasOwn(ownAnswers(state.own, at).companyAnswers ?? {}, key);
      state = putCompanyAnswer(state, at, key, typed || (mine && !isPageOnlyValue(key, field)) ? { text: field.value } : null);
      continue;
    }
    const spec = known.shared.find((one) => one.key === key);
    if (!spec || isCompanyDerivedKey(key)) continue;
    const own = ownAnswers(state.own, at).masterValues;
    const mine = own !== undefined && Object.hasOwn(own, key);
    // What is kept already and prints this stays as it was typed.
    if (printFieldValue(spec, (mine ? own[key] : state.masterValues[key]) ?? "").trim() === field.value.trim()) continue;
    const value = fieldInputValue(field.value, spec.type);
    state = mine ? { ...state, own: setOwnAnswer(state.own, at, "masterValues", key, value) } : { ...state, masterValues: { ...state.masterValues, [key]: value } };
  }

  for (const id of after.sectionOrder) {
    const [was, now] = [before.sections[id], after.sections[id]!];
    if (!was || copyOwner(after, id) || (was.on === now.on && was.by === now.by)) continue;
    const own = state.sectionTicks.companies[companyId]?.[templateId]?.[id] !== undefined;
    const ticked = now.by === "person" || (now.by === "batch" && !own);
    // Decided by its rule or default again, or by the batch's tick: the tick that was here goes.
    if (ticked || was.by === "person" || was.by === "batch") state = { ...state, sectionTicks: setSectionTick(state.sectionTicks, { templateId, sectionId: id, ...(own ? { companyId } : {}) }, ticked ? now.on : null) };
  }

  for (const [list, people] of Object.entries(after.people)) {
    const tag = listTag(known.lists, list);
    if (tag === null || sameJson(people, before.people[list])) continue;
    const own = ownAnswers(state.own, at).people;
    const mine = own !== undefined && Object.hasOwn(own, tag);
    const keys = (all: typeof people) => [...new Set(all.map((one) => personRecordKey(one.key)))];
    if (keys(people).join() !== keys(before.people[list] ?? []).join()) {
      state = mine ? { ...state, own: setOwnAnswer(state.own, at, "people", tag, keys(people)) } : { ...state, people: { ...state.people, [companyId]: { ...state.people[companyId], [tag]: keys(people) } } };
    }
    const asked = known.lists.find((one) => one.section === tag)?.fields ?? [];
    for (const person of people) {
      const was = before.people[list]?.find((one) => one.key === person.key);
      for (const { key, type } of asked) {
        const now = person.fields["item." + key];
        if (!was || !now || was.fields["item." + key]?.value === now.value) continue;
        const personKey = personRecordKey(person.key);
        if (formatPersonAnswer(state.personAnswers[companyId]?.[tag]?.[personKey]?.[key] ?? "", type).text === now.value) continue;
        state = { ...state, personAnswers: setPersonAnswer(state.personAnswers, { companyId, section: tag, personKey, fieldKey: key }, now.value) };
      }
    }
  }
  return state;
}
