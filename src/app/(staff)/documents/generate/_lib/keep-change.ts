import { ownValue } from "@/lib/own-value";
import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import type { AgreedValue } from "@/lib/live-doc/agreed-value";
import { isPageOnlyValue } from "@/lib/live-doc/is-page-only-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { copyOwner } from "@/lib/live-doc/people/copy-owner";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { sameJson } from "@/lib/live-doc/same-json";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { parseFieldChoices } from "@/lib/templates/fields/parse-field-choices";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { formatPersonAnswer } from "@/lib/templates/oak-doc/format-person-answer";
import { offeredTo } from "@/lib/templates/party/offered-to";
import { pickFor } from "@/lib/templates/party/pick-for";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { answerFromValues, type PickedAnswer } from "./answer-from-values";
import type { DocumentAt } from "./document-at";
import { documentAnswers } from "./document-answers";
import { listTag } from "./list-tag";
import { orderWithMissing } from "./order-with-missing";
import { ownAnswers } from "./own-answers";
import { setOwnAnswer } from "./set-own-answer";
import { setOwnDocument } from "./set-own-document";
import { setPersonAnswer } from "./set-person-answer";
import { setSectionTick } from "./set-section-tick";
import type { CompanyDefaults } from "./setup-types";
import type { WizardState } from "./wizard-types";

export type ChangeWith = {
  // The questions with one answer for a document, and those answered with a person or a fee of the company.
  shared: readonly FieldSpec[];
  questions: readonly CompanyQuestion[];
  lists: readonly PersonQuestionSection[];
  // The picks made so far with the values they gave, newest last.
  picks: readonly PickedAnswer[];
  // What the server filled in where nobody chose, and the agreement the document is for.
  defaults?: CompanyDefaults;
  agreementId?: string | null;
  // What that agreement gives by itself, by field.
  agreed?: Readonly<Record<string, AgreedValue>>;
};

// Writes what somebody changed in one document, by box, on the page or with Undo, into the answers of that document, from which it is made. No other document is touched.
// before and after are the document's values. Wording is no answer and is not looked at, and neither is a value that belongs to the page alone (isPageOnlyValue).
export function keepChange(start: WizardState, at: DocumentAt, before: LiveState, after: LiveState, known: ChangeWith): WizardState {
  let state = start;
  const { companyId, templateId } = at;
  const changed = (key: string) => {
    const [was, now] = [ownValue(before.fields, key), ownValue(after.fields, key)];
    return was !== undefined && now !== undefined && (was.value !== now.value || was.source !== now.source || was.idKey !== now.idKey);
  };
  for (const question of known.questions) {
    if (!Object.hasOwn(after.fields, question.key)) continue;
    const keys = [question.key, ...(question.type === "person" ? question.details.map((detail) => detail.key) : [])];
    if (keys.some((key) => changed(key) && !isPageOnlyValue(key, after.fields[key]!))) state = { ...state, own: setOwnAnswer(state.own, at, "companyAnswers", question.key, answerFromValues(question, after, known.picks)) };
  }
  for (const key of after.fieldOrder.filter(changed)) {
    const field = after.fields[key]!;
    if (recordFieldType(key) !== null) {
      // Without an answer it is the record's value again.
      const typed = !isPageOnlyValue(key, field) && (field.source === "person" || field.source === "batch");
      state = { ...state, own: setOwnAnswer(state.own, at, "companyAnswers", key, typed ? { text: field.value } : undefined) };
      continue;
    }
    const asked = known.shared.find((one) => one.key === key);
    if (!asked || isCompanyDerivedKey(key)) continue;
    // As this document asks it: another template may have a field of the same name for something else.
    const spec = { ...asked, type: field.type, choices: parseFieldChoices(field.options) };
    const given = ownValue(ownAnswers(state.own, at).masterValues, key) ?? (ownValue(state.masterValues, key)?.trim() || asked.usual) ?? "";
    // The agreement's own value, back for a blank or with Undo, is nobody's answer: a later one of the agreement prints too.
    if (field.source === "agreement" && ownValue(known.agreed, key)?.value === field.value) {
      state = { ...state, own: setOwnAnswer(state.own, at, "masterValues", key, ownValue(state.masterValues, key)?.trim() ? "" : undefined) };
      continue;
    }
    // What is kept already and prints this stays as it was typed.
    if (printFieldValue(spec, given).trim() === field.value.trim()) continue;
    state = { ...state, own: setOwnAnswer(state.own, at, "masterValues", key, fieldInputValue(field.value, spec.type)) };
  }

  // Moved, taken out, or either undone. What was added stays known, so that a section Undo took away can come back.
  const [here, now] = [baseSectionIds(before), baseSectionIds(after)];
  if (now.join() !== here.join()) {
    const mine = ownAnswers(state.own, at);
    const order = orderWithMissing(mine.sections?.order ?? [], here, now);
    state = { ...state, own: setOwnDocument(state.own, at, { ...mine, sections: { order, added: mine.sections?.added ?? [] } }) };
  }
  for (const id of after.sectionOrder) {
    const [was, now] = [before.sections[id], after.sections[id]!];
    if (!was || copyOwner(after, id) || (was.on === now.on && was.by === now.by)) continue;
    // Decided by its rule or default again: the tick that was here goes.
    if (now.by === "person" || was.by === "person") state = { ...state, sectionTicks: setSectionTick(state.sectionTicks, { companyId, templateId, sectionId: id }, now.by === "person" ? now.on : null) };
  }

  for (const [list, people] of Object.entries(after.people)) {
    const tag = listTag(known.lists, list);
    if (tag === null) continue;
    const order = after.peopleOrder?.[list];
    if (!sameJson(order ?? null, before.peopleOrder?.[list] ?? null)) state = { ...state, own: setOwnAnswer(state.own, at, "peopleOrder", tag, order) };
    // Who is changed in a list of an agreement is changed for that agreement: it is chosen from then on.
    if (known.agreementId && isAgreementRepeat(listRepeat(list)) && !(sameJson(order ?? null, before.peopleOrder?.[list] ?? null) && sameJson(people, before.people[list]))) state = { ...state, own: setOwnDocument(state.own, at, { ...ownAnswers(state.own, at), agreementId: known.agreementId }) };
    if (sameJson(people, before.people[list])) continue;
    const section = known.lists.find((one) => one.section === tag);
    // What is asked about the people of an agreement's own list is only in the document.
    const asked = section?.fields ?? Object.entries(after.itemFields ?? {}).map(([key, { type }]) => ({ key: key.slice("item.".length), type: type === "number" || type === "currency" || type === "date" ? type : ("text" as const) }));
    const keys = (all: typeof people) => [...new Set(all.map((one) => personRecordKey(one.key)))];
    const [listed, now] = [keys(before.people[list] ?? []), keys(people)];
    // Who is only moved in a list that has everybody of the company keeps it so: whoever joins later is in it too. An agreement's own list is another thing once anybody moves in it.
    const isOnlyMoved = !isAgreementRepeat(listRepeat(list)) && listed.toSorted().join() === now.toSorted().join() && !Object.hasOwn(ownAnswers(state.own, at).people ?? {}, tag);
    if (now.join() !== listed.join() && !isOnlyMoved) {
      const offered = new Set((section?.companies ?? []).filter((one) => one.companyId === companyId).flatMap(offeredTo).map((party) => party.key));
      const picked = documentAnswers(state, at, known.defaults).people[tag] ?? [];
      state = { ...state, own: setOwnAnswer(state.own, at, "people", tag, now.map((key) => pickFor(key, picked, offered))) };
    }
    for (const person of people) {
      const was = before.people[list]?.find((one) => one.key === person.key);
      for (const { key, type } of asked) {
        const now = person.fields["item." + key];
        if (!was || !now || was.fields["item." + key]?.value === now.value) continue;
        const personKey = personRecordKey(person.key);
        if (formatPersonAnswer(ownValue(documentAnswers(state, at, known.defaults).personAnswers[tag]?.[personKey], key) ?? "", type).text === now.value) continue;
        state = setPersonAnswer(state, at, { section: tag, personKey, fieldKey: key }, now.value, known.defaults);
      }
    }
  }
  return state;
}
