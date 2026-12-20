import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Whether the form's workspace has a logo to show at the top of the page (a cheap check; the image itself is served by the logo route).
export async function hasPublicFormLogo(ctx: Ctx): Promise<boolean> {
  const letterhead = await getScopedDb(ctx).workspaceLetterhead.findFirst({ select: { logoFileId: true } });
  return Boolean(letterhead?.logoFileId);
}
