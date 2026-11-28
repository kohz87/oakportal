import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { clientIp } from "@/lib/http/client-ip";
import { readCappedForm } from "@/lib/http/read-capped-form";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { checkFormPostRate } from "./check-form-post-rate";
import { draftTokenFromForm } from "./draft-token-from-form";
import { FORM_MAX_BODY_BYTES } from "./form-body-limit";
import { formAccessFor } from "./form-access-for";
import { formString } from "./form-string";
import { formPagePath } from "./form-page-path";
import { makeFormPublicCtx } from "./make-form-public-ctx";
import type { FormPostTarget } from "./form-post-target";
import { noticeCodeOfFormError } from "./notice-code-of-form-error";
import { resolveFormByPublicId } from "./resolve-form-by-public-id";
import { seeOther } from "./see-other";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export type FormPostHandler = (ctx: Ctx, form: FormData, target: FormPostTarget) => Promise<string>;

// Shared order for every public form post (save, upload, submit), following the request upload route:
// 1. server action / RSC headers refused (403); 2. a declared length is required and within the limit (411 / 413);
// 3. the public id must resolve (unknown is a 404 and records nothing); 4. the per-address, address-wide and per-form
// limits are checked before the body is read (only a post within them is recorded); then the form must be open
// (unpublished or deleted is a 404); 5. the body is read with a cap; 6. the handler runs and answers 303
// back to the page with a notice code only.
export async function runFormPost(request: Request, publicId: string, handle: FormPostHandler): Promise<Response> {
  if (isServerActionRequest(request.headers)) return new Response("Forbidden", { status: 403 });
  const header = request.headers.get("content-length");
  if (header === null || !/^\d+$/.test(header.trim())) return new Response("Length required", { status: 411 });
  if (Number(header) > FORM_MAX_BODY_BYTES) return new Response("Payload too large", { status: 413 });
  const found = await resolveFormByPublicId(publicId);
  if (!found) return new Response("Not found", { status: 404 });
  // From here on only the canonical id from the lookup is used.
  const canonicalId = found.publicId;
  if (!(await checkFormPostRate(clientIp(request.headers), canonicalId))) {
    return seeOther(formPagePath(canonicalId, { msg: "rate" }));
  }
  const ctx = makeFormPublicCtx(found.workspaceId, found.formId);
  const access = await formAccessFor(ctx, found.formId);
  if (access === "hidden") return new Response("Not found", { status: 404 });
  if (access === "closed") return seeOther(formPagePath(canonicalId, { msg: "closed" }));
  const capped = await readCappedForm(request, FORM_MAX_BODY_BYTES);
  if (!capped.ok) {
    if (capped.status === 413) return new Response("Payload too large", { status: 413 });
    return seeOther(formPagePath(canonicalId, { msg: "invalid" }));
  }
  const draft = draftTokenFromForm(capped.form);
  const link = formString(capped.form, "link");
  const target: FormPostTarget = { publicId: canonicalId, workspaceId: found.workspaceId, formId: found.formId };
  try {
    return seeOther(await handle(ctx, capped.form, target));
  } catch (err) {
    if (!(err instanceof AppError)) logUnexpectedError("Public form post failed", err);
    return seeOther(formPagePath(canonicalId, { draft, link, msg: noticeCodeOfFormError(err) }));
  }
}