import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { makeLivePeople } from "@/lib/live-doc/make-live-people";
import { sameJson } from "@/lib/live-doc/same-json";
import { setField } from "@/lib/live-doc/set-field";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { lookupPath } from "@/lib/templates/lookup-path";
import { assertDraftDocument } from "../assert-draft-document";
import { loadLiveDocument } from "../load-live-document";
import { loadPrintData } from "../load-print-data";
import { readItemAnswers } from "../sources/read-item-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { withMasterValues } from "../with-master-values";
import { readStoredLive } from "./read-stored-live";
import { writeLiveDocument } from "./write-live-document";

// Reads the values of a live engagement letter again, from its agreement and the company's records, into the letter's own text: what was
// written in it stays, and so does every value somebody typed in it. Rules then decide the sections again. Nothing is saved when nothing
// changed. Null for a letter that is not live. The caller checks permissions.
export async function refreshLetterValues(ctx: Ctx, documentId: string): Promise<{ missing: string[] } | null> {
  const doc = await loadLiveDocument(ctx, documentId);
  const before = readStoredLive(doc);
  if (!before) return null;
  assertDraftDocument(doc);
  const db = getScopedDb(ctx);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { batchId: true, configuration: true } });
  const batch = item && (await db.documentGenerationBatch.findFirst({ where: { id: item.batchId }, select: { masterFieldValues: true } }));
  if (!batch || !doc.companyId) throw new ConflictError("The values of this letter can't be read again.");
  const specs = liveFieldSpecs(before.state);
  const master = (batch.masterFieldValues ?? {}) as Record<string, string>;
  const { questions } = splitCompanyQuestions(specs);
  const answers = await resolveCompanyAnswers(ctx, { companyId: doc.companyId, answers: readItemAnswers(item.configuration), questions });
  const loaded = await loadPrintData(ctx, doc.companyId, { idFields: [], idKeys: {}, mayPrint: false, secrets: new Set(), documentYearEnd: documentYearEnd(specs, master) });
  const data = withMasterValues({ ...formatFieldValues(master, specs).values, ...answers.values }, loaded.data);
  const by = { at: new Date().toISOString(), byId: ctx.userId };
  let state: LiveState = before.state;
  for (const key of state.fieldOrder) {
    const field = state.fields[key]!;
    const value = formatTokenValue(lookupPath({ data, aliases: {} }, key)) ?? "";
    const idKey = Object.hasOwn(answers.idKeys, key) && (value === "" || isMaskedId(value)) ? answers.idKeys[key]! : null;
    if (field.source === "person" || (field.value === value && field.idKey === idKey)) continue;
    state = setField(state, { key, person: null }, { value, source: field.source, sourceNote: field.sourceNote, idKey, ...by });
  }
  const { people: fresh } = makeLivePeople(data, loaded.peopleIdKeys);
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
  const { live: after } = applyLiveRules({ doc: before.doc, state });
  if (!doc.pdfFileId || !sameJson(before, after)) await writeLiveDocument(ctx, { doc, before, after, reason: "refreshed" });
  return { missing: blankKeys(after) };
}
