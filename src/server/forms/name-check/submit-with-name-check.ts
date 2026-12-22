import type { Ctx } from "@/lib/ctx/types";
import { formPagePath } from "@/server/forms/public/form-page-path";
import type { FormPostTarget } from "@/server/forms/public/form-post-target";
import { formString } from "@/server/forms/public/form-string";
import { keepAnswersOnDraft, type KeepInput } from "@/server/forms/public/keep-answers-on-draft";
import { pageOfFailedPost } from "@/server/forms/public/page-of-failed-post";
import { submitPublicForm, type SubmitPublicFormInput } from "@/server/forms/public/submit-public-form";
import { holdForNameCheck } from "./hold-for-name-check";
import { keepNameChecks } from "./keep-name-checks";
import type { KeptNameChecks } from "./kept-name-checks-keys";
import { loadKeptNameChecks } from "./load-kept-name-checks";
import { NameCheckHoldError } from "./name-check-hold-error";

type Sent = Awaited<ReturnType<typeof submitPublicForm>>;

// Submit with the company name rule. The names are looked at only after the answers have passed every other check and before
// anything is stored. An unseen name keeps the answers and files on a draft and sends the person back to the question (path);
// otherwise the response is sent (result). When the draft or its mark cannot be written the response is sent as it is, so a
// person is never held for ever. keep is emptied of its files once they are on the draft, so no later path stores them twice.
export async function submitWithNameCheck(
  ctx: Ctx,
  form: FormData,
  target: FormPostTarget,
  input: SubmitPublicFormInput,
  keep: KeepInput,
): Promise<{ path: string } | { result: Sent }> {
  const none: KeptNameChecks = { seen: {}, results: {} };
  let found: { hold: string[]; kept: KeptNameChecks } = { hold: [], kept: none };
  try {
    const result = await submitPublicForm(ctx, {
      ...input,
      holdBeforeStore: async ({ answers, hidden }) => {
        const kept = input.draftId ? await loadKeptNameChecks(ctx, input.draftId).catch(() => none) : none;
        found = await holdForNameCheck(ctx, { formId: target.formId, target, fields: keep.fields, hidden, answers, onlyKeys: null, form, kept });
        return found.hold.length > 0;
      },
    });
    return { result };
  } catch (err) {
    if (!(err instanceof NameCheckHoldError)) throw err;
  }
  // A carry draft: kept for the person's next press, not listed to staff as a saved draft.
  const saved = await keepAnswersOnDraft(ctx, form, target, { ...keep, carryOnly: true, notice: "name-checked" });
  if (saved && (await keepNameChecks(ctx, saved.draftId, found.kept).catch(() => false))) {
    const postedPage = formString(form, "page") || null;
    const page = await pageOfFailedPost(ctx, { draftId: saved.draftId, formId: target.formId, fields: keep.fields, bad: found.hold, notice: "name-checked", postedPage });
    return { path: formPagePath(target.publicId, { draft: saved.token, link: formString(form, "link"), msg: "name-checked", page }) };
  }
  if (!saved) return { result: await submitPublicForm(ctx, input) };
  // The files are on the draft now, and the draft was just written from this very page, so its ID stamps are not checked again.
  keep.uploads = [];
  if (saved.token) form.set("draft", saved.token);
  return { result: await submitPublicForm(ctx, { ...input, draftId: saved.draftId, uploads: [], idStamps: undefined }) };
}
