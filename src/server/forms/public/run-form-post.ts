import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { clientIp } from "@/lib/http/client-ip";
import { readCappedForm } from "@/lib/http/read-capped-form";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { checkFormPostRate } from "./check-form-post-rate";
import { checkFormStepRate } from "./check-form-step-rate";
import { draftCookieForRedirect } from "./draft-cookie-for-redirect";
import { draftTokenFromForm } from "./draft-token-from-form";
import { FORM_MAX_BODY_BYTES } from "./form-body-limit";
import { formHasFile } from "./form-has-file";
import { formAccessFor } from "./form-access-for";
import { formString } from "./form-string";
import { formPagePath } from "./form-page-path";
import { makeFormPublicCtx } from "./make-form-public-ctx";
import type { FormPostTarget } from "./form-post-target";
import { noticeCodeOfFormError } from "./notice-code-of-form-error";
import { resolveFormByPublicId } from "./resolve-form-by-public-id";
import { plausibleReceiptToken } from "./receipt/plausible-receipt-token";
import { seeOther } from "./see-other";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// The confirmation page's one post holds only a receipt token.
const CONFIRMATION_BODY_BYTES = 4096;

export type FormPostHandler = (ctx: Ctx, form: FormData, target: FormPostTarget) => Promise<string>;

// Shared order for every public form post (save, upload, submit), following the request upload route:
// 1. server action / RSC headers refused (403); 2. a declared length is required and within the limit (411 / 413);
// 3. the public id must resolve (unknown is a 404 and records nothing); 4. the per-address, address-wide and per-form
// limits are checked before the body is read (only a post within them is recorded); then the form must be open
// (unpublished or deleted is a 404); 5. the body is read with a cap; 6. the handler runs and answers 303
// back to the page with a notice code only.
// limits "step" (Continue and Back on a paged form) uses its own, wider buckets, so a long form does not use up the save and
// submit allowance; it still throttles abuse. A step sends no mail and builds no PDF.
export async function runFormPost(
  request: Request,
  publicId: string,
  handle: FormPostHandler,
  limits: "post" | "step" = "post",
  // A post that comes from the confirmation page ("Email me a copy") keeps the person on it: a closed form does not stop it, and the post limit
  // sends them back to the page with their receipt and a notice instead of to the blank form.
  options: { fromConfirmation?: boolean } = {},
): Promise<Response> {
  if (isServerActionRequest(request.headers)) return new Response("Forbidden", { status: 403 });
  const header = request.headers.get("content-length");
  if (header === null || !/^\d+$/.test(header.trim())) return new Response("Length required", { status: 411 });
  if (Number(header) > FORM_MAX_BODY_BYTES) return new Response("Payload too large", { status: 413 });
  const found = await resolveFormByPublicId(publicId);
  if (!found) return new Response("Not found", { status: 404 });
  // From here on only the canonical id from the lookup is used.
  const canonicalId = found.publicId;
  const withinLimit = limits === "step" ? checkFormStepRate : checkFormPostRate;
  if (!(await withinLimit(clientIp(request.headers), canonicalId))) {
    if (options.fromConfirmation) {
      // Only a few KB are read: the post holds just the receipt token, and a refused caller must not make the server read a large body.
      const small = await readCappedForm(request, CONFIRMATION_BODY_BYTES);
      const receipt = small.ok ? plausibleReceiptToken(formString(small.form, "r")) : null;
      return seeOther(formPagePath(canonicalId, { done: true, ...(receipt ? { receipt } : {}), msg: "copy-limit" }));
    }
    return seeOther(formPagePath(canonicalId, { msg: "rate" }));
  }
  const ctx = makeFormPublicCtx(found.workspaceId, found.formId);
  const access = await formAccessFor(ctx, found.formId);
  if (access === "hidden") return new Response("Not found", { status: 404 });
  if (access === "closed" && !options.fromConfirmation) return seeOther(formPagePath(canonicalId, { msg: "closed" }));
  const capped = await readCappedForm(request, options.fromConfirmation ? CONFIRMATION_BODY_BYTES : FORM_MAX_BODY_BYTES);
  if (!capped.ok) {
    if (capped.status === 413) return new Response("Payload too large", { status: 413 });
    return seeOther(formPagePath(canonicalId, options.fromConfirmation ? { done: true, msg: "copy-failed" } : { msg: "invalid" }));
  }
  // A step that carries a file is an upload like any other: it also counts against the save and submit limit.
  if (limits === "step" && formHasFile(capped.form) && !(await checkFormPostRate(clientIp(request.headers), canonicalId))) {
    return seeOther(formPagePath(canonicalId, { draft: draftTokenFromForm(capped.form), link: formString(capped.form, "link"), msg: "rate", page: (formString(capped.form, "page") ?? "").slice(0, 200) || null }));
  }
  const draft = draftTokenFromForm(capped.form);
  const link = formString(capped.form, "link");
  // A failed post opens the page it came from (the address only ever holds a page key; the page checks it).
  const page = (formString(capped.form, "page") ?? "").slice(0, 200) || null;
  const target: FormPostTarget = { publicId: canonicalId, workspaceId: found.workspaceId, formId: found.formId, ip: clientIp(request.headers) };
  try {
    const location = await handle(ctx, capped.form, target);
    return seeOther(location, draftCookieForRedirect(location, canonicalId, limits === "step"));
  } catch (err) {
    if (!(err instanceof AppError)) logUnexpectedError("Public form post failed", err);
    if (options.fromConfirmation) {
      const receipt = plausibleReceiptToken(formString(capped.form, "r"));
      return seeOther(formPagePath(canonicalId, { done: true, ...(receipt ? { receipt } : {}), msg: "copy-failed" }));
    }
    return seeOther(formPagePath(canonicalId, { draft, link, msg: noticeCodeOfFormError(err), page }));
  }
}