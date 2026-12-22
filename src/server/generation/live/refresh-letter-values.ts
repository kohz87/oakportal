import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { fieldSource } from "@/lib/live-doc/field-source";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import { liveYearEnd } from "@/lib/live-doc/live-year-end";
import { makeLivePeople } from "@/lib/live-doc/make-live-people";
import { maskTypedIds } from "@/lib/live-doc/mask-typed-ids";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { sameJson } from "@/lib/live-doc/same-json";
import { setField } from "@/lib/live-doc/set-field";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { lookupPath } from "@/lib/templates/lookup-path";
import { deadRefsText } from "@/lib/templates/numbering/dead-refs-text";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { assertDraftDocument } from "../assert-draft-document";
import { loadLiveDocument } from "../load-live-document";
import { loadPrintData } from "../load-print-data";
import { readItemAnswers } from "../sources/read-item-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { loadTypedIds } from "./load-typed-ids";
import { readStoredLive } from "./read-stored-live";
import { writeLiveDocument } from "./write-live-document";

// Reads the values of a live engagement letter again, from its agreement and the company's records, into the letter's own text: what was
// written in it stays, and so does every value somebody typed or picked in it. Rules then decide the sections again. Nothing is saved when
// nothing changed. message: what still stops it from being finalised beside the missing fields. Null for a letter that is not live. The
// caller checks permissions.
export async function refreshLetterValues(ctx: Ctx, documentId: string): Promise<{ missing: string[]; message: string } | null> {
  const doc = await loadLiveDocument(ctx, documentId);
  const before = readStoredLive(doc);
  if (!before) return null;
  assertDraftDocument(doc);
  const db = getScopedDb(ctx);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { batchId: true, configuration: true, createdAt: true } });
  const batch = item && (await db.documentGenerationBatch.findFirst({ where: { id: item.batchId }, select: { masterFieldValues: true } }));
  const { companyId } = doc;
  if (!batch || !companyId) throw new ConflictError("The values of this letter can't be read again.");
  const known = await loadTypedIds(db, documentId);
  const specs = liveFieldSpecs(before.state);
  const { questions } = splitCompanyQuestions(specs);
  // A person or fee chosen in the letter itself replaced the batch's answer, with all their details.
  const chosen = questions.filter((question) => before.state.fields[question.key]!.source !== fieldSource(question.key));
  const kept = new Set(chosen.flatMap((question) => [question.key, ...(question.type === "person" ? question.details.map((detail) => detail.key) : [])]));
  const answers = await resolveCompanyAnswers(ctx, { companyId, answers: readItemAnswers(item.configuration), questions: questions.filter((question) => !kept.has(question.key)), since: item.createdAt, place: "In the document" });
  const by = { at: new Date().toISOString(), byId: ctx.userId };
  const read = (live: typeof before, data: Record<string, unknown>, derived: boolean) => {
    let { state } = live;
    for (const key of state.fieldOrder) {
      const field = state.fields[key]!;
      if (isCompanyDerivedKey(key) !== derived || field.source === "person" || kept.has(key)) continue;
      const value = formatTokenValue(lookupPath({ data, aliases: {} }, key)) ?? "";
      const idKey = Object.hasOwn(answers.idKeys, key) && (value === "" || isMaskedId(value)) ? answers.idKeys[key]! : null;
      if ((field.value === value && field.idKey === idKey) || (field.idKey && value !== "" && known[field.idKey] === value)) continue;
      state = setField(state, { key, person: null }, { value, source: field.source, sourceNote: field.sourceNote, idKey, ...by });
    }
    return { doc: live.doc, state };
  };
  // The answers first: they decide the sections, and these say which question holds the financial year of the fees.
  const answered = applyLiveRules(read(before, { ...formatFieldValues((batch.masterFieldValues ?? {}) as Record<string, string>, specs).values, ...answers.values, ...answers.typedIds }, false)).live;
  const loaded = await loadPrintData(ctx, companyId, { idFields: [], idKeys: {}, mayPrint: false, secrets: new Set(), documentYearEnd: liveYearEnd(answered) });
  let { state } = read(answered, loaded.data, true);
  const { people: fresh } = makeLivePeople(loaded.data, loaded.peopleIdKeys);
  for (const [list, people] of Object.entries(state.people)) {
    for (const person of people) {
      const now = person.idKey && fresh[list]?.find((one) => one.idKey === person.idKey);
      if (!now) continue;
      for (const [key, field] of Object.entries(person.fields)) {
        const value = Object.hasOwn(now.fields, key) ? now.fields[key]!.value : field.value;
        if (field.source !== "person" && field.value !== value) state = setField(state, { key, person: { list, key: person.key } }, { value, source: field.source, sourceNote: null, idKey: null, ...by });
      }
    }
  }
  const { live: after, typedIds } = maskTypedIds(applyLiveRules({ doc: answered.doc, state }).live, known, newId);
  if (!doc.pdfFileId || !sameJson(before, after)) await writeLiveDocument(ctx, { doc, before, after, typedIds, reason: "refreshed" });
  return { missing: blankKeys(after), message: deadRefsText(findDeadRefs(renderLiveHtml(after))) };
}
