import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { asJsonRecord } from "./as-json-record";
import { assertCanSubmitForm } from "./assert-can-submit-form";
import { buildFormPublicUrl } from "./build-form-public-url";
import { collectMappedAnswers } from "./collect-mapped-answers";
import { draftExpiresAt } from "./draft-expiry";
import { encodeAnswers } from "./encode-answers";
import { findRespondentEmail } from "./find-respondent-email";
import { generateFormToken } from "./generate-form-token";
import { hashFormToken } from "./hash-form-token";
import { loadPublishedForm } from "./load-published-form";
import { pickRespondent } from "./pick-respondent";
import { parseFormSettings } from "./public/form-settings";
import { saveFormDraftSchema } from "./schemas";
import { toAnswerFields } from "./to-answer-fields";
import { toInputJson } from "./to-input-json";
import { validateDraftAnswers } from "./validate-draft-answers";
import { verifyUploadAnswers } from "./verify-upload-answers";

// Saves a part-finished response. Only answers given are checked, so required questions may be empty. A new draft gets
// a resume token (stored hashed, and encrypted for copying); an existing one is found by its token and updated.
export async function saveFormDraft(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveFormDraftSchema, input);
  await assertCanSubmitForm(ctx, data.formId);
  const form = await loadPublishedForm(ctx, data.formId);
  // A form that does not let people save and come back refuses a deliberate save. A failed submit still keeps what was typed (recovery), so nothing is lost.
  if (!data.recovery && !parseFormSettings(form.settings).saveAndContinue) throw new ConflictError("This form does not allow saving to finish later.");
  const fields = toAnswerFields(form.fields);
  const values = validateDraftAnswers(fields, data.answers);
  const now = new Date();
  const scoped = getScopedDb(ctx);
  const existing = data.draftToken
    ? await scoped.formDraft.findFirst({ where: { draftTokenHash: hashFormToken(data.draftToken), formId: form.id, expiresAt: { gt: now } } })
    : null;
  const draftId = existing?.id ?? newId();
  await verifyUploadAnswers(ctx, { formId: form.id, draftId, fields, values });
  const stored = encodeAnswers(fields, values);
  // The page never shows an ID number back, so a blank ID input means "keep what is saved": carry the stored value over.
  // Except for an ID the person just typed wrongly: the old one is cleared, so it can never be submitted in its place.
  if (existing) {
    const before = asJsonRecord(existing.answers);
    const cleared = new Set(data.clearStoredKeys ?? []);
    for (const field of fields) {
      if (cleared.has(field.key)) continue;
      if (field.isIdNumber && stored[field.key] === undefined && before[field.key] !== undefined) stored[field.key] = before[field.key];
    }
    // The post never carries a read-only answer, so a prefilled one already saved is carried over.
    for (const field of form.fields) {
      if (cleared.has(field.key) || !field.isReadOnly) continue;
      if (stored[field.key] === undefined && before[field.key] !== undefined) stored[field.key] = before[field.key] as (typeof stored)[string];
    }
  }
  const { clearByTarget } = collectMappedAnswers(form.fields, values);
  const respondent = pickRespondent(clearByTarget, findRespondentEmail(fields, values));
  if (existing) {
    await scoped.formDraft.updateMany({
      where: { id: existing.id },
      data: { answers: toInputJson(stored), respondentName: respondent.name, respondentEmail: respondent.email, lastSavedAt: now, expiresAt: draftExpiresAt(now), ...(data.contactLinkId ? { contactLinkId: data.contactLinkId } : {}) },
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
        lastSavedAt: now,
        expiresAt: draftExpiresAt(now),
      },
    });
    await writeAudit(tx, ctx, { action: "FORM_DRAFT_SAVED", resource: "forms", resourceId: form.id, summary: "Saved a draft of " + form.title });
  });
  return { draftId, token, url: buildFormPublicUrl(form.publicId, { kind: "draft", value: token }) };
}
