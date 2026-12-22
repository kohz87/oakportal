import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { draftTokenFromForm } from "./draft-token-from-form";
import type { FormNoticeCode } from "./form-notice-code";
import type { FormPostTarget } from "./form-post-target";
import { keepTypedAnswers } from "./keep-typed-answers";
import { readIdStamps } from "./read-id-stamps";
import type { PublicFormField } from "./public-form-view";
import type { AttachedUpload } from "./read-attached-uploads";

export interface KeptOnDraft {
  /** The resume token; null when the draft was saved without one (the link is then the draft's own). */
  token: string | null;
  draftId: string;
  /** Question keys that were wrong or rejected, for the page to mark. Question keys only. */
  bad: string[];
}

export interface KeepInput {
  answers: Record<string, unknown>;
  fields: readonly PublicFormField[];
  uploads: AttachedUpload[];
  contactLinkId: string | null;
  notice: FormNoticeCode;
  rejectedKeys?: readonly string[];
  /** Only these questions are saved; the answers of every other question on the draft are kept as they are. */
  onlyKeys?: readonly string[];
  /** A Continue or Back save: kept on the draft for the person's next page only, never listed to staff. */
  carryOnly?: boolean;
  /** The person pressed Save and continue later: the draft is a saved draft even though this save only keeps what was typed. */
  saved?: boolean;
  /** An entry the person removed from a repeating section: the saved ID numbers of that section close the gap. */
  removedEntry?: { startKey: string; index: number };
}

// Keeps what the person typed on a draft: the valid answers are saved, the wrong ones are left out and their typed text is
// kept for the page to show again, and attached files are stored. Returns null when even that cannot be saved. Shared by a
// failed submit, a save, and a page's Continue or Back.
export async function keepAnswersOnDraft(ctx: Ctx, form: FormData, target: FormPostTarget, kept: KeepInput): Promise<KeptOnDraft | null> {
  const save = (answers: Record<string, unknown>, clearStoredKeys: string[] = []) =>
    saveFormDraft(ctx, {
      formId: target.formId,
      draftToken: draftTokenFromForm(form),
      contactLinkId: kept.contactLinkId,
      answers,
      clearStoredKeys,
      recovery: true,
      fileKeys: kept.uploads.map((upload) => upload.fieldKey),
      onlyKeys: kept.onlyKeys,
      carryOnly: kept.carryOnly,
      saved: kept.saved,
      removedEntry: kept.removedEntry,
      idStamps: readIdStamps(form),
    });
  try {
    let saved;
    let bad: string[] = [];
    try {
      saved = await save(kept.answers);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      const real = new Set(kept.fields.map((field) => field.key));
      bad = Object.keys(err.fieldErrors).filter((key) => real.has(key));
      const wrong = new Set(Object.keys(err.fieldErrors));
      const clearIds = kept.fields.filter((field) => field.isIdNumber && bad.includes(field.key)).map((field) => field.key);
      saved = await save(Object.fromEntries(Object.entries(kept.answers).filter(([key]) => !wrong.has(key))), clearIds);
      await keepTypedAnswers(ctx, saved.draftId, kept.fields, bad, kept.answers, err.fieldErrors);
    }
    for (const upload of kept.uploads) {
      await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
    }
    const rejected = kept.rejectedKeys ?? [];
    return { token: saved.token, draftId: saved.draftId, bad: [...new Set([...bad, ...rejected])] };
  } catch {
    return null;
  }
}
