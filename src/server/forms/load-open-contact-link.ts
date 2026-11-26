import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";

// A personal link that has not been used yet and is still in date. Used links cannot take a second answer.
export async function loadOpenContactLink(ctx: Ctx, formId: string, linkId: string) {
  const link = await getScopedDb(ctx).contactFormLink.findFirst({
    where: { id: linkId, formId, unlinkedAt: null },
    select: { id: true, contactId: true, submissionId: true, expiresAt: true },
  });
  if (!link) throw new NotFoundError("This link is not available.");
  if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) throw new ConflictError("This link has expired.");
  if (link.submissionId) throw new ConflictError("This link has already been used.");
  return link;
}
