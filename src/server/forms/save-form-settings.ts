import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ValidationError } from "@/lib/errors";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { formSettingsPatchSchema } from "@/lib/forms/settings/form-settings-patch-schema";
import { mergeFormSettings } from "@/lib/forms/settings/merge-form-settings";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { readRespondentSettings } from "@/lib/forms/settings/read-respondent-settings";
import { errorCodeOf } from "@/lib/log/error-code-of";
import { logger } from "@/lib/log/logger";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { singaporeLocalToIso } from "@/lib/time/singapore-local-to-iso";
import { describeSettingsChange } from "./describe-settings-change";
import { orderKeysByForm } from "./order-keys-by-form";
import { isAnswerable } from "./answerable-types";
import { loadFormOrThrow } from "./load-form-or-throw";
import { refillRespondentNames } from "./refill-respondent-names";
import { RenamingUnfinishedError } from "./renaming-unfinished-error";

const saveSettingsInputSchema = z.object({
  formId: z.string().trim().min(1).max(64),
  patch: z.record(z.string(), z.unknown()),
});

// The closing time as typed in the form: a Singapore wall-clock time with no offset.
const SINGAPORE_LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// Saves a settings patch (see formSettingsPatchSchema) and returns the form, or null when nothing changed (no write, no audit).
// Keys outside the patch stay as they are. Staff emails cannot be switched on without a recipient, and the responses list
// can only show questions of this form that take an answer.
export async function saveFormSettings(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(saveSettingsInputSchema, input);
  const patchInput: Record<string, unknown> = { ...data.patch };
  if (typeof patchInput.closesAt === "string" && SINGAPORE_LOCAL_TIME.test(patchInput.closesAt)) {
    const iso = singaporeLocalToIso(patchInput.closesAt);
    if (iso === null) {
      const message = "Choose a real date and time for when the form closes.";
      throw new ValidationError(message, { closesAt: [message] });
    }
    patchInput.closesAt = iso;
  }
  const parsed = parseOrThrow(formSettingsPatchSchema, patchInput);
  await requirePermission(ctx, "forms", "update");
  const before = await loadFormOrThrow(ctx, data.formId);
  const scoped = getScopedDb(ctx);

  let patch = parsed;
  const summaryKeys = parsed.responseTable?.summaryFieldKeys;
  if (summaryKeys !== undefined) {
    const questions = await scoped.formField.findMany({ where: { formId: before.id }, orderBy: { position: "asc" }, select: { key: true, type: true } });
    const typeOf = new Map(questions.map((question) => [question.key, question.type]));
    if (summaryKeys.some((key) => !typeOf.has(key))) {
      const message = "Choose questions that are on this form for the responses list.";
      throw new ValidationError(message, { "responseTable.summaryFieldKeys": [message] });
    }
    const answerable = summaryKeys.filter((key) => {
      const type = typeOf.get(key);
      return type !== undefined && isAnswerable(type);
    });
    patch = { ...parsed, responseTable: { ...parsed.responseTable, summaryFieldKeys: orderKeysByForm(answerable, questions.map((question) => question.key)) } };
  }

  const merged = mergeFormSettings(before.settings, patch);
  if (patch.notifications?.staffEmailEnabled === true && readFormSettings(merged).notifications.completionRecipientEmails.length === 0) {
    const message = "Add at least one email address first.";
    throw new ValidationError(message, { "notifications.completionRecipientEmails": [message] });
  }
  // Saving the name questions renames what was received, after the settings are stored. It runs even when they did not change,
  // so saving again finishes a renaming that stopped part way.
  const renames = patch.respondent?.nameFieldKeys !== undefined;
  const unchanged = isDeepStrictEqual(asJsonRecord(before.settings), merged);
  // The choice being replaced is stored with the new one, so the renaming knows which names it gave, also on a second try.
  if (renames && !unchanged) {
    const was = readRespondentSettings(asJsonRecord(before.settings));
    const earlier = [...(was.renamingFrom ?? []), was.nameFieldKeys].filter((keys) => keys.length > 0);
    merged.respondent = { ...asJsonRecord(merged.respondent), renamingFrom: [...new Map(earlier.map((keys) => [JSON.stringify(keys), keys])).values()] };
  }

  const saved = unchanged
    ? null
    : await scoped.$transaction(async (tx) => {
        const form = await tx.form.update({
          where: { id: before.id },
          data: { settings: toInputJson(merged), updatedById: ctx.userId },
        });
        await writeAudit(tx, ctx, {
          action: "FORM_UPDATED",
          resource: "forms",
          resourceId: form.id,
          summary: describeSettingsChange(patch as Record<string, unknown>, form.title),
        });
        return form;
      });
  if (renames) {
    try {
      await refillRespondentNames(ctx, before.id);
    } catch (err) {
      // The name and code only: a database message can carry answers.
      logger.warn("Respondent names were not all set again", { errorName: err instanceof Error ? err.name : typeof err, errorCode: errorCodeOf(err) });
      throw new RenamingUnfinishedError();
    }
  }
  return saved;
}
