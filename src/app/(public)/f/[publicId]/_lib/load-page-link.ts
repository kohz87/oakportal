import type { Ctx } from "@/lib/ctx/types";
import { isContactLinkOpen } from "@/server/forms/public/is-contact-link-open";
import { loadContactLink } from "@/server/forms/public/load-contact-link";
import { resolveContactLinkToken } from "@/server/forms/public/resolve-contact-link-token";

export interface PageLink {
  token: string | null;
  valid: boolean;
}

// A personal link in the query: valid only while it is open and belongs to this form. No link is valid.
export async function loadPageLink(ctx: Ctx, formId: string, query: string | null): Promise<PageLink> {
  const token = query === null || query.trim() === "" ? null : query.trim();
  if (token === null) return { token: null, valid: true };
  const resolved = await resolveContactLinkToken(token);
  if (!resolved || resolved.formId !== formId || resolved.workspaceId !== ctx.workspaceId) return { token: null, valid: false };
  const link = await loadContactLink(ctx, resolved.linkId, formId);
  const open = link !== null && isContactLinkOpen(link, new Date());
  return { token, valid: open };
}
