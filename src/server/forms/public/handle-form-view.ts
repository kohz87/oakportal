import { clientIp } from "@/lib/http/client-ip";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { buildFormViewCookie } from "./build-form-view-cookie";
import { checkFormViewRate } from "./check-form-view-rate";
import { formAccessFor } from "./form-access-for";
import { formViewPixel } from "./form-view-pixel";
import { hasFormViewCookie } from "./has-form-view-cookie";
import { makeFormPublicCtx } from "./make-form-public-ctx";
import { recordFormView } from "./record-form-view";
import { resolveFormByPublicId } from "./resolve-form-by-public-id";

// GET /f/<publicId>/seen, loaded as an image by the public form page. Counts one view per browser session: an unknown id is
// a 404 and records nothing; a browser that already has the cookie is not counted again; then the per-address and per-form
// limits (the address is only ever hashed); a form that is not open is not counted. Every answer is the pixel, so a page
// never shows an error for this.
export async function handleFormView(request: Request, publicId: string): Promise<Response> {
  if (isServerActionRequest(request.headers)) return new Response("Forbidden", { status: 403 });
  const found = await resolveFormByPublicId(publicId);
  if (!found) return new Response("Not found", { status: 404 });
  if (hasFormViewCookie(request.headers.get("cookie"), publicId)) return formViewPixel();
  const ctx = makeFormPublicCtx(found.workspaceId, found.formId);
  if ((await formAccessFor(ctx, found.formId)) !== "open") return formViewPixel();
  if (!(await checkFormViewRate(clientIp(request.headers), publicId))) return formViewPixel();
  await recordFormView(ctx, found.formId);
  return formViewPixel(buildFormViewCookie(publicId));
}
