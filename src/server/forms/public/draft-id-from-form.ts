import { resolveDraftToken } from "./resolve-draft-token";
import { draftTokenFromForm } from "./draft-token-from-form";
import type { FormPostTarget } from "./form-post-target";

// The draft a posted form continues, when its token is live and belongs to this form. Otherwise null.
export async function draftIdFromForm(form: FormData, target: FormPostTarget): Promise<string | null> {
  const token = draftTokenFromForm(form);
  if (token === null) return null;
  const resolved = await resolveDraftToken(token);
  if (!resolved || resolved.formId !== target.formId || resolved.workspaceId !== target.workspaceId) return null;
  return resolved.draftId;
}
