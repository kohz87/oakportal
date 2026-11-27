import { clientIp } from "@/lib/http/client-ip";
import { isCrossSiteEmbed } from "@/lib/http/is-cross-site-embed";
import { isPrefetchRequest } from "@/lib/http/is-prefetch-request";
import { isServerActionRequest } from "@/lib/surface/is-server-action-request";
import { buildFormViewCookie } from "./build-form-view-cookie";
import { checkFormViewRate } from "./check-form-view-rate";
import { formAccessFor } from "./form-access-for";
import { formViewPixel } from "./form-view-pixel";
import { hasFormViewCookie } from "./has-form-view-cookie";
import { makeFormPublicCtx } from "./make-form-public-ctx";
import { recordFormView } from "./record-form-view";
import { resolveFormByPublicId } from "./resolve-form-by-public-id";

// GET /f/<publicId>/seen, loaded as an image by the public form page. Counts one view per browser session: an unknown id
// (or one padded with spaces, which is not the canonical id) is a 404 and records nothing; a prefetch, or an image loaded by
// another site or opened as a document, is answered with the pixel and not counted; a browser that already has the cookie is
// not counted again; everything after the lookup uses only the canonical id; then the per-address and per-form
// limits (the address is only ever hashed); a form that is not open is not counted. Every answer is the pixel, so a page
// never shows an error for this.
export async function handleFormView(request: Request, publicId: string): Promise<Response> {
  if (isServerActionRequest(request.headers)) return new Response("Forbidden", { status: 403 });
  const found = await resolveFormByPublicId(publicId);
  if (!found) return new Response("Not found", { status: 404 });
  if (isPrefetchRequest(request.headers) || isCrossSiteEmbed(request.headers)) return formViewPixel();
  const canonicalId = found.publicId;
  if (hasFormViewCookie(request.headers.get("cookie"), canonicalId)) return formViewPixel();
  const ctx = makeFormPublicCtx(found.workspaceId, found.formId);
  if ((await formAccessFor(ctx, found.formId)) !== "open") return formViewPixel();
  if (!(await checkFormViewRate(clientIp(request.headers), canonicalId))) return formViewPixel();
  await recordFormView(ctx, found.formId);
  return formViewPixel(buildFormViewCookie(canonicalId));
}
