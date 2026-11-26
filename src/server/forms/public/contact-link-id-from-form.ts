import { formString } from "./form-string";
import { resolveContactLinkToken } from "./resolve-contact-link-token";
import type { FormPostTarget } from "./form-post-target";

// The personal contact link a posted form carries (hidden input "link"), as its row id, when it belongs to this form.
export async function contactLinkIdFromForm(form: FormData, target: FormPostTarget): Promise<string | null> {
  const token = formString(form, "link");
  if (token === null) return null;
  const resolved = await resolveContactLinkToken(token);
  if (!resolved || resolved.formId !== target.formId || resolved.workspaceId !== target.workspaceId) return null;
  return resolved.linkId;
}
