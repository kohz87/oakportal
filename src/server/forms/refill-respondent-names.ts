import { isDeepStrictEqual } from "node:util";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readRespondentSettings } from "@/lib/forms/settings/read-respondent-settings";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { ValidatedAnswers } from "./answer-types";
import { loadFormQuestions } from "./asked/load-form-questions";
import { responseQuestions } from "./asked/response-questions";
import { collectMappedAnswers } from "./collect-mapped-answers";
import { loadFormOrThrow } from "./load-form-or-throw";
import { pickRespondent } from "./pick-respondent";
import { respondentNameFromAnswers } from "./respondent-name-from-answers";
import { SAVED_DRAFTS_ONLY } from "./saved-drafts-only";

const BATCH_SIZE = 200;

interface NameRow {
  id: string;
  respondentName: string | null;
  answers: unknown;
  askedQuestions?: unknown;
  lastSavedAt?: Date;
}

// Sets the respondent name of every response of a form, and of every live saved draft, again: from the chosen questions, else from the
// answer mapped to a name or company (so clearing the choice goes back to that). Where neither gives a name, the stored one is
// removed only if an earlier choice (respondent.renamingFrom) gave it; a name from anywhere else stays. Running it twice changes
// nothing. Works in batches of 200 by id. Returns how many rows changed, and writes one audit entry when any did. When every row
// is done it removes renamingFrom, so a run that stopped part way can be finished by running it again.
export async function refillRespondentNames(ctx: Ctx, formId: string): Promise<number> {
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, formId);
  const { nameFieldKeys: keys, renamingFrom } = readRespondentSettings(asJsonRecord(form.settings));
  const scoped = getScopedDb(ctx);
  const today = await loadFormQuestions(ctx, form.id);
  const select = { id: true, respondentName: true, answers: true } as const;
  const afterCursor = (cursor: string | null) => (cursor === null ? {} : { id: { gt: cursor } });
  const targets = [
    {
      find: (cursor: string | null): Promise<NameRow[]> =>
        scoped.formSubmission.findMany({ where: { formId: form.id, ...afterCursor(cursor) }, orderBy: { id: "asc" }, take: BATCH_SIZE, select: { ...select, askedQuestions: true } }),
      // updateMany, so a row that has gone since it was read is passed over instead of failing the batch.
      write: (row: NameRow, name: string | null) => scoped.formSubmission.updateMany({ where: { id: row.id }, data: { respondentName: name } }),
    },
    {
      find: (cursor: string | null): Promise<NameRow[]> =>
        scoped.formDraft.findMany({
          where: { formId: form.id, expiresAt: { gt: new Date() }, ...SAVED_DRAFTS_ONLY, ...afterCursor(cursor) },
          orderBy: { id: "asc" },
          take: BATCH_SIZE,
          select: { ...select, lastSavedAt: true },
        }),
      // A draft saved or submitted since it was read keeps what that save gave it.
      write: (row: NameRow, name: string | null) => scoped.formDraft.updateMany({ where: { id: row.id, lastSavedAt: row.lastSavedAt }, data: { respondentName: name } }),
    },
  ];
  let changed = 0;
  for (const target of targets) {
    let cursor: string | null = null;
    for (;;) {
      const rows: NameRow[] = await target.find(cursor);
      if (rows.length === 0) break;
      cursor = rows[rows.length - 1]!.id;
      const writes = rows.flatMap((row) => {
        const answers = asJsonRecord(row.answers) as ValidatedAnswers;
        // A picked choice in a name reads as it did when the response was sent.
        const { fields } = responseQuestions({ today, asked: row.askedQuestions, answers });
        const { name } = pickRespondent(collectMappedAnswers(fields, answers).clearByTarget, null, respondentNameFromAnswers(fields, answers, keys));
        if (name === row.respondentName) return [];
        // An earlier choice's name counts in both ways of joining it, so one stored with dots between a person's names is still taken back.
        const given = name !== null || (renamingFrom ?? []).some((earlier) => [false, true].some((allDots) => respondentNameFromAnswers(fields, answers, earlier, allDots) === row.respondentName));
        return given ? [target.write(row, name)] : [];
      });
      if (writes.length > 0) for (const written of await scoped.$transaction(writes)) changed += written.count;
      if (rows.length < BATCH_SIZE) break;
    }
  }
  if (changed > 0) {
    await scoped.$transaction(async (tx) => {
      await writeAudit(tx, ctx, {
        action: "FORM_UPDATED",
        resource: "forms",
        resourceId: form.id,
        summary: "Set the respondent name again on " + changed + (changed === 1 ? " response or draft" : " responses and drafts") + " of " + form.title,
      });
    });
  }
  if (renamingFrom !== undefined) {
    await scoped.$transaction(async (tx) => {
      const current = await tx.form.findFirst({ where: { id: form.id }, select: { settings: true } });
      const settings = asJsonRecord(current?.settings);
      // A choice saved while this ran has its own renaming to finish, so its list stays.
      if (!isDeepStrictEqual(settings.respondent, asJsonRecord(form.settings).respondent)) return;
      const respondent = { ...asJsonRecord(settings.respondent) };
      delete respondent.renamingFrom;
      await tx.form.update({ where: { id: form.id }, data: { settings: toInputJson({ ...settings, respondent }) } });
    });
  }
  return changed;
}
