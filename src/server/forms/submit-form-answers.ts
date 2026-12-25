import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { automationEventKey } from "@/server/automations/events/automation-event-key";
import { emitAutomationEvent } from "@/server/automations/events/emit-automation-event";
import { buildAskedQuestions } from "./asked/build-asked-questions";
import { maybeRewordedWhileAnswering } from "./asked/maybe-reworded-while-answering";
import { assertCanSubmitForm } from "./assert-can-submit-form";
import { buildSubmissionFlags } from "./build-submission-flags";
import { collectMappedAnswers } from "./collect-mapped-answers";
import { collectUploadFileIds } from "./collect-upload-file-ids";
import { encodeAnswers } from "./encode-answers";
import { findIdNumberMatch } from "./find-id-number-match";
import { findRespondentEmail } from "./find-respondent-email";
import { loadCurrentValues } from "./load-current-values";
import { loadDraftForSubmit } from "./load-draft-for-submit";
import { loadOpenContactLink } from "./load-open-contact-link";
import { loadPublishedForm } from "./load-published-form";
import { pickRespondent } from "./pick-respondent";
import { respondentNameFromAnswers } from "./respondent-name-from-answers";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readRespondentSettings } from "@/lib/forms/settings/read-respondent-settings";
import { nameCheckFieldKeys } from "./name-check/name-check-field-keys";
import { recheckNameChecks } from "./name-check/recheck-name-checks";
import { withNameCheckResults } from "./name-check/with-name-check-results";
import { isUniqueViolation } from "@/server/admin-identity/is-unique-violation";
import { submissionIdForToken } from "./submission-id-for-token";
import { submitFormAnswersSchema } from "./schemas";
import { toAnswerFields } from "./to-answer-fields";
import { toInputJson } from "./to-input-json";
import { toJsonOrDbNull } from "./to-json-or-db-null";
import { toProposalFieldRows } from "./to-proposal-field-rows";
import { validateFormAnswers } from "./validate-form-answers";
import { verifyUploadAnswers } from "./verify-upload-answers";

export interface SubmitFormAnswersResult {
  submissionId: string;
  // Null when no answer maps onto a record, so no intake item was needed.
  proposalId: string | null;
  // The personal link this response used up (from the post or from the resumed draft), or null.
  linkId: string | null;
  // True when this post repeated one already accepted (same submit token): nothing new was stored.
  duplicate?: boolean;
}

// The one path for a finished response. Validates the answers, stores the submission with the wording of its questions (ID numbers encrypted), attaches
// the files answered (a draft's files move from the draft), deletes the draft, marks a personal link used, and creates
// the intake proposal for mapped answers. Nothing changes on a company or contact until a person accepts a field in intake.
export async function submitFormAnswers(
  ctx: Ctx,
  input: unknown,
): Promise<SubmitFormAnswersResult> {
  const data = parseOrThrow(submitFormAnswersSchema, input);
  await assertCanSubmitForm(ctx, data.formId);
  const form = await loadPublishedForm(ctx, data.formId);
  const fields = toAnswerFields(form.fields);
  const values = validateFormAnswers(fields, data.answers);
  const draft = data.draftId
    ? await loadDraftForSubmit(ctx, form.id, data.draftId)
    : null;
  await verifyUploadAnswers(ctx, {
    formId: form.id,
    draftId: draft?.id ?? null,
    fields,
    values,
  });
  // The link on the post wins; a resumed draft keeps the link it was started from.
  const linkId = data.contactLinkId ?? draft?.contactLinkId ?? null;
  const link = linkId ? await loadOpenContactLink(ctx, form.id, linkId) : null;
  const companyId = draft?.companyId ?? null;
  const contactId = link?.contactId ?? null;

  const { mapped, clearByTarget } = collectMappedAnswers(form.fields, values);
  const current = await loadCurrentValues(
    ctx,
    { companyId, contactId },
    mapped.map((entry) => entry.target),
  );
  const rows = toProposalFieldRows(mapped, current);
  const flags = await buildSubmissionFlags(ctx, {
    fields: form.fields,
    values,
    contactId,
    companyId,
    mapsCompany: mapped.some((entry) => entry.target.startsWith("company.")),
  });
  const answers = encodeAnswers(fields, values);
  const nameKeys = readRespondentSettings(asJsonRecord(form.settings)).nameFieldKeys;
  const respondent = pickRespondent(
    clearByTarget,
    findRespondentEmail(fields, values),
    respondentNameFromAnswers(form.fields, answers, nameKeys),
  );
  const idNumberMatch = findIdNumberMatch(form.fields, values);
  const uploadIds = collectUploadFileIds(fields, values);
  const submissionId = data.submitToken
    ? submissionIdForToken(ctx.workspaceId, form.id, data.submitToken)
    : newId();
  const proposalId = rows.length > 0 ? newId() : null;

  if (data.submitToken) {
    const earlier = await getScopedDb(ctx).formSubmission.findFirst({
      where: { id: submissionId },
      select: { id: true },
    });
    if (earlier)
      return { submissionId, proposalId: null, linkId: null, duplicate: true };
  }
  // Checked here again, before the transaction: the browser's own result is never trusted. Hidden questions have no value left.
  const nameCheckResults = await recheckNameChecks(ctx, values, nameCheckFieldKeys(form.fields));
  const metadata = withNameCheckResults(idNumberMatch ? { idNumberMatch } : {}, nameCheckResults);
  const maybeReworded = await maybeRewordedWhileAnswering(ctx, { questions: form.fields, answers, draftStartedAt: draft?.createdAt ?? null, submitToken: data.submitToken ?? null });
  const askedQuestions = { ...buildAskedQuestions(form.fields, answers), ...(maybeReworded ? { maybeReworded } : {}) };
  try {
    return await storeSubmission();
  } catch (err) {
    // A parallel post of the same page won the race for this submission id: the response is already in.
    if (data.submitToken && isUniqueViolation(err))
      return { submissionId, proposalId: null, linkId: null, duplicate: true };
    throw err;
  }

  function storeSubmission(): Promise<SubmitFormAnswersResult> {
    return getScopedDb(ctx).$transaction(async (tx) => {
      await tx.formSubmission.create({
        data: {
          id: submissionId,
          workspaceId: ctx.workspaceId,
          formId: form.id,
          companyId,
          status: "COMPLETED",
          respondentName: respondent.name,
          respondentEmail: respondent.email,
          answers: toInputJson(answers),
          askedQuestions: toInputJson(askedQuestions),
          ...(Object.keys(metadata).length > 0 ? { metadata: toInputJson(metadata) } : {}),
          submittedAt: new Date(),
        },
      });
      await tx.form.updateMany({
        where: { id: form.id },
        data: { submissionsCount: { increment: 1 } },
      });
      if (uploadIds.length > 0) {
        await tx.formUpload.updateMany({
          where: {
            formId: form.id,
            fileId: { in: uploadIds },
            submissionId: null,
          },
          data: { submissionId },
        });
      }
      if (draft) {
        // A draft's uploads are detached from the draft before the draft goes, so its cascade cannot delete them.
        await tx.formUpload.updateMany({
          where: { draftId: draft.id },
          data: { draftId: null },
        });
        // Conditional: a second submit of the same draft finds it gone and is refused, rolling this response back.
        const consumed = await tx.formDraft.deleteMany({
          where: { id: draft.id },
        });
        if (consumed.count === 0)
          throw new ConflictError("This saved draft was already submitted.");
      }
      if (link) {
        const claimed = await tx.contactFormLink.updateMany({
          where: { id: link.id, submissionId: null, unlinkedAt: null },
          data: { submissionId },
        });
        if (claimed.count === 0)
          throw new ConflictError("This link has already been used.");
      }
      if (proposalId) {
        await tx.proposal.create({
          data: {
            id: proposalId,
            workspaceId: ctx.workspaceId,
            source: "FORM",
            sourceName: form.title,
            resource: "forms",
            changes: toInputJson({ flags }),
            sourceKind: "FORM",
            title: respondent.name
              ? "Response from " + respondent.name
              : "Response to " + form.title,
            sourceRef: submissionId,
            companyId,
            contactId,
          },
        });
        for (const row of rows) {
          await tx.proposalField.create({
            data: {
              workspaceId: ctx.workspaceId,
              proposalId,
              fieldKey: row.fieldKey,
              label: row.label,
              currentValue: toJsonOrDbNull(row.currentValue),
              incomingValue: toInputJson(row.incomingValue),
            },
          });
        }
      }
      await emitAutomationEvent(tx, ctx, {
        trigger: "FORM_SUBMITTED",
        eventKey: automationEventKey({ trigger: "FORM_SUBMITTED", subjectId: submissionId }),
        subjectId: submissionId,
        formId: form.id,
      });
      await writeAudit(tx, ctx, {
        action: "FORM_SUBMITTED",
        resource: "forms",
        resourceId: submissionId,
        summary: "Response received for " + form.title,
        proposalId: proposalId ?? undefined,
      });
      return { submissionId, proposalId, linkId: link?.id ?? null };
    });
  }
}
