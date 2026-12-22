import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { assertCanSubmitForm } from "./assert-can-submit-form";
import { buildFormPublicUrl } from "./build-form-public-url";
import { carryDraftExpiresAt } from "./carry-draft-expiry";
import { collectMappedAnswers } from "./collect-mapped-answers";
import { draftExpiresAt } from "./draft-expiry";
import { draftLifetimeDays } from "./draft-lifetime-days";
import { laterOf } from "./later-of";
import { encodeAnswers } from "./encode-answers";
import { findRespondentEmail } from "./find-respondent-email";
import { generateFormToken } from "./generate-form-token";
import { hashFormToken } from "./hash-form-token";
import { loadPublishedForm } from "./load-published-form";
import { pickRespondent } from "./pick-respondent";
import { respondentNameFromAnswers } from "./respondent-name-from-answers";
import { readRespondentSettings } from "@/lib/forms/settings/read-respondent-settings";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { loadDraftUploads } from "./public/load-draft-uploads";
import { pruneHiddenAnswers } from "./rules/prune-hidden-answers";
import { countEntries } from "./repeat/count-entries";
import { staleIdSections } from "./repeat/stale-id-sections";
import { withoutSectionIds } from "./repeat/without-section-ids";
import { readRepeatSections } from "./repeat/read-repeat-sections";
import { reimposeDroppedIds } from "./repeat/reimpose-dropped-ids";
import { shiftStoredEntries } from "./repeat/shift-stored-entries";
import { shiftPersonChoices } from "./public/shift-person-choices";
import { saveFormDraftSchema } from "./schemas";
import type { ValidatedAnswers } from "./answer-types";
import { toAnswerFields } from "./to-answer-fields";
import { toInputJson } from "./to-input-json";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { isBlankAnswer } from "./is-blank-answer";
import { applyUnpostedDefaults } from "./public/apply-unposted-defaults";
import { validateDraftAnswers } from "./validate-draft-answers";
import { verifyUploadAnswers } from "./verify-upload-answers";

// Saves a part-finished response. Only answers given are checked, so required questions may be empty. A new draft gets
// a resume token (stored hashed, and encrypted for copying); an existing one is found by its token and updated.
export async function saveFormDraft(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveFormDraftSchema, input);
  await assertCanSubmitForm(ctx, data.formId);
  const form = await loadPublishedForm(ctx, data.formId);
  // A form that does not let people save and come back refuses a deliberate save. A failed submit still keeps what was typed (recovery), so nothing is lost.
  if (!data.recovery && !readFormSettings(form.settings).saveAndContinue) throw new ConflictError("This form does not allow saving to finish later.");
  const fields = toAnswerFields(form.fields);
  const now = new Date();
  const lifetime = draftExpiresAt(now, draftLifetimeDays(form.settings));
  const scoped = getScopedDb(ctx);
  const existing = data.draftToken
    ? await scoped.formDraft.findFirst({ where: { draftTokenHash: hashFormToken(data.draftToken), formId: form.id, expiresAt: { gt: now } } })
    : null;
  const stored0 = existing ? asJsonRecord(existing.answers) : {};
  // Saved ID numbers follow their people only while the page is current: a page drawn from an older draft (another tab removed or added a
  // person, or the same Remove was posted twice) has its saved IDs of that section turned into "asked again". Otherwise a removed entry's
  // saved ID is taken out with it and the later ones move up.
  const stale = new Set(staleIdSections(fields, stored0, data.idStamps).map((section) => section.start.key));
  let before = stored0;
  // The ID slots dropped for an out-of-date page: they stay marked in what is saved, so the person is stopped once about them.
  const dropped: Record<string, unknown> = {};
  const peopleOf: Record<string, number> = {};
  const drop = (section: ReturnType<typeof readRepeatSections>[number], askAll: boolean) => {
    const people = countEntries(section, data.answers);
    const marked = withoutSectionIds(before, section, people, askAll);
    for (const member of section.fields) if (marked[member.key] !== before[member.key]) { dropped[member.key] = marked[member.key]; peopleOf[member.key] = people; }
    before = marked;
  };
  for (const section of readRepeatSections(fields)) {
    const removing = data.removedEntry?.startKey === section.start.key ? data.removedEntry : null;
    if (stale.has(section.start.key)) {
      drop(section, (data.idStamps?.[section.start.key] ?? "") !== "");
      // The page that removed a person is out of date, so which place went is not known: a choice of a person of this section is asked again,
      // except when the draft holds exactly the people the page had (then the place is the page's).
      if (removing) before = shiftPersonChoices(before, section, countEntries(section, stored0) === countEntries(section, data.answers) + 1 ? removing.index : null, fields);
    } else if (removing) {
      // A dropdown fed by this section keeps "new-person:<n>": the people after the removed one move up with them. The whole shift (saved
      // answers of the entries too, a read-only role and a saved ID included) runs while the draft holds more people than the page has left
      // (the posted answers are the page after its removal; the draft may hold one just added elsewhere). When it holds no more, the page is
      // a second post of the same Remove or knows of a person the draft has since lost: nothing is moved, and saved IDs, which could now
      // sit beside another person, are asked again.
      if (countEntries(section, before) > countEntries(section, data.answers)) {
        before = shiftPersonChoices(shiftStoredEntries(before, section, removing.index), section, removing.index, fields);
      } else {
        drop(section, false);
      }
    }
  }
  // A page post replaces only its own questions: every other saved answer stays, and counts for the rules.
  const onPage = data.onlyKeys ? new Set(data.onlyKeys) : null;
  const offPage: Record<string, unknown> = {};
  if (onPage) for (const [key, value] of Object.entries(before)) if (!onPage.has(key)) offPage[key] = value;
  const cleared = new Set(data.clearStoredKeys ?? []);
  // Saved answers the post leaves out: the page never shows an ID number back, and never posts a read-only answer.
  const carried: Record<string, unknown> = {};
  for (const field of form.fields) {
    const answerField = fields.find((candidate) => candidate.key === field.key);
    if (cleared.has(field.key) || !(answerField?.isIdNumber || field.isReadOnly)) continue;
    if (before[field.key] !== undefined) carried[field.key] = before[field.key];
  }
  // Files are not among the posted answers, so a question with a file (kept or arriving) is marked as answered for the rules.
  const filed = [...(existing ? (await loadDraftUploads(ctx, existing.id)).map((upload) => upload.fieldKey) : []), ...(data.fileKeys ?? [])];
  const fileMarkers: Record<string, unknown> = Object.fromEntries(filed.map((key) => [key, ["kept"]]));
  // A hidden or read-only question with a default counts with that default for the rules, as it does on submit, so an answer to a
  // question that depends on it is not taken for hidden. These are for the rules only; they are not stored.
  const withDefaults = applyUnpostedDefaults(fields, { ...data.answers, ...carried }, singaporeDayKey(now));
  // A read-only answer the page never posts is carried with its default for every entry (an entry added since the last save included),
  // so what is saved is what the rules and the page see.
  for (const field of form.fields) if (field.isReadOnly && Array.isArray(carried[field.key]) && Array.isArray(withDefaults[field.key])) carried[field.key] = withDefaults[field.key];
  const defaulted = Object.fromEntries(Object.entries(withDefaults).filter(([key]) => isBlankAnswer(data.answers[key]) && !(key in carried)));
  const values = validateDraftAnswers(fields, data.answers, { ...offPage, ...defaulted, ...carried, ...fileMarkers });
  const draftId = existing?.id ?? newId();
  await verifyUploadAnswers(ctx, { formId: form.id, draftId, fields, values });
  const stored = reimposeDroppedIds(encodeAnswers(fields, values), dropped, peopleOf);
  // A blank ID input means "keep what is saved", so the stored value is carried over (a wrong one just typed is in cleared,
  // so the old one can never be submitted in its place). A prefilled read-only answer is carried over the same way.
  for (const [key, value] of Object.entries(carried)) {
    if (stored[key] === undefined) stored[key] = value as (typeof stored)[string];
  }
  for (const [key, value] of Object.entries(offPage)) if (stored[key] === undefined) stored[key] = value as (typeof stored)[string];
  // A carried answer of a question that is now hidden is dropped with the rest.
  for (const key of pruneHiddenAnswers(fields, { ...stored, ...defaulted, ...fileMarkers }).hidden) delete stored[key];
  const { clearByTarget } = collectMappedAnswers(form.fields, values);
  const picked = pickRespondent(clearByTarget, findRespondentEmail(fields, values));
  // A page that has no name or email question keeps the ones saved from an earlier page.
  const respondent = onPage && existing ? { name: picked.name ?? existing.respondentName, email: picked.email ?? existing.respondentEmail } : picked;
  // With name questions chosen, the name is worked out from everything saved (they may sit on several pages), so a cleared answer drops out.
  const nameKeys = readRespondentSettings(asJsonRecord(form.settings)).nameFieldKeys;
  if (nameKeys.length > 0) {
    respondent.name = pickRespondent(collectMappedAnswers(form.fields, stored as ValidatedAnswers).clearByTarget, null, respondentNameFromAnswers(form.fields, stored, nameKeys)).name;
  }
  // A carry draft (page Continue or Back) is not a saved draft: kept a week, left out of the staff lists. A person's own save
  // turns it into a saved draft; a failed submit keeps it a carry draft.
  const meta = asJsonRecord(existing?.metadata);
  const wasCarry = meta["carryOnly"] === true;
  const carry = data.saved === true ? false : existing ? wasCarry && (data.carryOnly === true || data.recovery === true) : data.carryOnly === true;
  const expiresAt = carry ? carryDraftExpiresAt(now) : lifetime;
  // What the draft remembers about itself: that it is a carry draft, and which questions a page has already shown (so a
  // preselected choice is offered on a page not yet visited but never put back after the person cleared it).
  const nextMeta: Record<string, unknown> = { ...meta };
  delete nextMeta["carryOnly"];
  if (carry) nextMeta["carryOnly"] = true;
  // A draft saved as a whole form has no list (every question counts as shown): a page does not start one on it.
  if (data.onlyKeys && (!existing || Array.isArray(meta["seenKeys"]))) nextMeta["seenKeys"] = [...new Set([...(Array.isArray(meta["seenKeys"]) ? (meta["seenKeys"] as string[]) : []), ...data.onlyKeys])];
  const metadata = Object.keys(nextMeta).length > 0 ? toInputJson(nextMeta) : Prisma.DbNull;
  if (existing) {
    await scoped.formDraft.updateMany({
      where: { id: existing.id },
      data: {
        answers: toInputJson(stored), respondentName: respondent.name, respondentEmail: respondent.email, lastSavedAt: now,
        // A carry draft keeps its week; a saved draft takes the form's lifetime and never loses a later date staff gave.
        expiresAt: carry ? expiresAt : laterOf(existing.expiresAt, expiresAt),
        metadata,
        ...(data.contactLinkId ? { contactLinkId: data.contactLinkId } : {}),
      },
    });
    return { draftId: existing.id, token: data.draftToken ?? null, url: buildFormPublicUrl(form.publicId, { kind: "draft", value: data.draftToken ?? "" }) };
  }
  const token = generateFormToken();
  await scoped.$transaction(async (tx) => {
    await tx.formDraft.create({
      data: {
        id: draftId,
        workspaceId: ctx.workspaceId,
        formId: form.id,
        respondentName: respondent.name,
        respondentEmail: respondent.email,
        contactLinkId: data.contactLinkId ?? null,
        draftTokenHash: hashFormToken(token),
        draftTokenEncrypted: encryptText(token),
        answers: toInputJson(stored),
        ...(Object.keys(nextMeta).length > 0 ? { metadata } : {}),
        lastSavedAt: now,
        expiresAt,
      },
    });
    await writeAudit(tx, ctx, { action: "FORM_DRAFT_SAVED", resource: "forms", resourceId: form.id, summary: "Saved a draft of " + form.title });
  });
  return { draftId, token, url: buildFormPublicUrl(form.publicId, { kind: "draft", value: token }) };
}
