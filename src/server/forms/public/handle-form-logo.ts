import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { detectLogoType } from "@/server/workspace-settings/detect-logo-type";
import { formAccessFor } from "./form-access-for";
import { loadFormRow } from "./load-form-row";
import { makeFormPublicCtx } from "./make-form-public-ctx";
import { readPublicFormLogo } from "./read-public-form-logo";
import { resolveFormByPublicId } from "./resolve-form-by-public-id";

// The workspace logo shown at the top of a public form. Unknown, hidden, unpublished or deleted forms, forms that hide the
// logo, workspaces without a logo, and bytes that are not PNG or JPEG all answer 404. Sends no mail and builds no PDF.
export async function handleFormLogo(request: Request, publicId: string): Promise<Response> {
  const notFound = () => new Response("Not found", { status: 404 });
  const found = await resolveFormByPublicId(publicId);
  if (!found) return notFound();
  const ctx = makeFormPublicCtx(found.workspaceId, found.formId);
  if ((await formAccessFor(ctx, found.formId)) === "hidden") return notFound();
  const row = await loadFormRow(ctx, found.formId);
  if (!row || readFormSettings(row.settings).hideLogo) return notFound();
  const logo = await readPublicFormLogo(ctx);
  if (!logo) return notFound();
  // The type comes from the bytes, never from the stored name or type.
  let type: "image/png" | "image/jpeg";
  try {
    type = await detectLogoType(logo.bytes);
  } catch {
    return notFound();
  }
  return new Response(new Uint8Array(logo.bytes), {
    status: 200,
    headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=300" },
  });
}
