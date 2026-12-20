import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { fileDataUri } from "@/server/generation/file-data-uri";

// The workspace logo as a data URI for the PDF header. Null when there is no logo or it cannot be read: a PDF never fails because of its logo.
// Reads the letterhead's logo directly (readWorkspaceLogo needs workspace permission; this runs for the public and for staff who only read forms).
export async function loadPdfLogo(ctx: Ctx): Promise<string | null> {
  try {
    const letterhead = await getScopedDb(ctx).workspaceLetterhead.findFirst({ select: { logoFileId: true } });
    if (!letterhead?.logoFileId) return null;
    return await fileDataUri(ctx, letterhead.logoFileId);
  } catch (err) {
    logUnexpectedError("Form PDF logo could not be read", err);
    return null;
  }
}
