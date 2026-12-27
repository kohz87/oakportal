import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { findMaskedIds } from "@/lib/live-doc/find-masked-ids";
import { movedPeopleText } from "@/lib/live-doc/people/moved-people-text";
import { ownsAgreementList } from "@/lib/live-doc/people/owns-agreement-list";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { fieldSource } from "@/lib/live-doc/field-source";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import { liveYearEnd } from "@/lib/live-doc/live-year-end";
import { makeLivePeople } from "@/lib/live-doc/make-live-people";
import { maskTypedIds } from "@/lib/live-doc/mask-typed-ids";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { sameJson } from "@/lib/live-doc/same-json";
import { setField } from "@/lib/live-doc/set-field";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { withEffectiveDate } from "@/lib/live-doc/with-effective-date";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { lookupPath } from "@/lib/templates/lookup-path";
import { deadRefsText } from "@/lib/templates/numbering/dead-refs-text";
import { findDeadRefs } from "@/lib/templates/numbering/find-dead-refs";
import { assertDraftDocument } from "../assert-draft-document";
import { loadEffectiveDates } from "../agreement/load-effective-dates";
import { letterFieldValues } from "../agreement/letter-field-values";
import { readItemAgreement } from "../agreement/read-item-agreement";
import { withChosenAgreement } from "../agreement/with-chosen-agreement";
import { loadLiveDocument } from "../load-live-document";
import { readOwnValues } from "../read-own-values";
import { itemPeople } from "../person-answers/item-people";
import { mayPrintFullIds } from "../id-numbers/may-print-full-ids";
import { loadPrintData } from "../load-print-data";
import { readItemAnswers } from "../sources/read-item-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { loadMadeLive } from "../versions/load-made-live";
import { loadTypedIds } from "./load-typed-ids";
import { refreshLiveAgreement } from "./refresh-live-agreement";
import { refreshLivePeople } from "./refresh-live-people";
import { readStoredLive } from "./read-stored-live";
import { writeLiveDocument } from "./write-live-document";

// Reads the values of a live engagement letter again, from its agreement and the company's records, into the letter's own text: what was
// written in it stays, and so does every value somebody typed or picked in it. Rules then decide the sections again. Nothing is saved when
// nothing changed, unless the page still shows dots for an ID number this person may print. Whoever has left the company is taken out, and whoever
// joined is named (joined) or, with addJoined, put in; people says so in a sentence (empty when nobody came or went). message: what still stops it from being finalised beside the missing fields. Null for a letter that is not live. The
// caller checks permissions.
export async function refreshLetterValues(ctx: Ctx, documentId: string, { addJoined = false }: { addJoined?: boolean } = {}): Promise<{ missing: string[]; blank: string[]; message: string; people: string; left: string[]; joined: string[] } | null> {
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
      // The effective date has a reading of its own (dated).
      if (field.source === "person" || isCompanyDerivedKey(key) !== derived || kept.has(key) || key === EFFECTIVE_DATE_KEY) continue;
      const value = formatTokenValue(lookupPath({ data, aliases: {} }, key)) ?? "";
      const idKey = Object.hasOwn(answers.idKeys, key) && (value === "" || isMaskedId(value)) ? answers.idKeys[key]! : null;
      if ((field.value === value && field.idKey === idKey) || (field.idKey && value !== "" && known[field.idKey] === value)) continue;
      state = setField(state, { key, person: null }, { value, source: field.source, sourceNote: field.sourceNote, idKey, ...by });
    }
    return { doc: live.doc, state };
  };
  // The answers first: they decide the sections, and these say which question holds the financial year of the fees.
  const master = await withChosenAgreement(ctx, { ...((batch.masterFieldValues ?? {}) as Record<string, string>), ...readOwnValues(item.configuration) }, readItemAgreement(item.configuration));
  const dated = withEffectiveDate(before, (await loadEffectiveDates(ctx, [documentId])).get(documentId));
  const answered = applyLiveRules(read(dated, { ...formatFieldValues(master, specs).values, ...letterFieldValues(ctx, master), ...answers.values, ...answers.typedIds }, false)).live;
  const loaded = await loadPrintData(ctx, companyId, { idFields: [], idKeys: {}, mayPrint: false, secrets: new Set(), documentYearEnd: liveYearEnd(answered) });
  // Its own signers or representatives, chosen in the letter or before it was made, stay whoever the agreement names.
  const own = new Set(Object.keys(before.state.people).filter((list) => ownsAgreementList(before.state, list, itemPeople(item.configuration))));
  const { people: listed } = makeLivePeople(loaded.data, loaded.peopleIdKeys);
  const { live: peopled, moved } = await refreshLivePeople(ctx, { live: read(answered, loaded.data, true), made: await loadMadeLive(ctx, documentId), companyId, listed, own, addJoined, ...by });
  const people = movedPeopleText(moved);
  const joined = [...new Set(moved.joined)];
  if (!peopled.doc.content?.length) throw new ConflictError(people + " Nothing of it is left. Make a new letter.", joined.length > 0 ? { joined } : {});
  const current = await refreshLiveAgreement(ctx, { live: peopled, documentId, companyId, own, ...by });
  const { live: after, typedIds } = maskTypedIds(applyLiveRules(current).live, known, newId);
  const reprint = !doc.pdfFileId || !sameJson(before, after) || (findMaskedIds(after, doc.content).length > 0 && (await mayPrintFullIds(ctx)));
  // What could not be opened again must never be stored: a scope of work can be too large for the letter.
  if (reprint) checkLiveJson({ contentJson: after.doc, liveState: after.state });
  if (reprint) await writeLiveDocument(ctx, { doc, before, after, typedIds, reason: "refreshed" });
  return { missing: blankKeys(after), blank: leftBlankKeys(after), message: deadRefsText(findDeadRefs(renderLiveHtml(after))), people, left: moved.left, joined };
}
