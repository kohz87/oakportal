import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import type { Ctx } from "@/lib/ctx/types";

// The ctx a public form respondent acts with: a client-link ctx whose link is the form. Nothing else is granted.
export function makeFormPublicCtx(workspaceId: string, formId: string): Ctx {
  return makeClientLinkCtx(workspaceId, "Form respondent", formId);
}
