import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import type { ResolvedUploadLinks } from "./vault-types";

export interface UploadLinkInput {
  companyId?: string | null;
  contactId?: string | null;
  requestItemId?: string | null;
}

// Checks the company, contact and request item ids inside the workspace. A request item fixes the company to the
// company that made the request. Contacts are only linked for a signed-in person (the link needs a creator).
export async function resolveUploadLinks(ctx: Ctx, input: UploadLinkInput): Promise<ResolvedUploadLinks> {
  const scoped = getScopedDb(ctx);
  let companyId = input.companyId ?? null;
  let requestItemId: string | null = null;
  if (input.requestItemId) {
    const item = await scoped.documentRequestItem.findFirst({
      where: { id: input.requestItemId },
      select: { id: true, requestId: true, status: true },
    });
    if (!item) throw new NotFoundError("This document request item was not found.");
    if (item.status === "RECEIVED") throw new ConflictError("This item already has a file.");
    if (ctx.channel === "client-link" && item.requestId !== ctx.linkId) {
      throw new PermissionError("This item is not on your request.");
    }
    const request = await scoped.clientRequest.findFirst({
      where: { id: item.requestId },
      select: { companyId: true, status: true },
    });
    if (!request) throw new NotFoundError("This document request was not found.");
    if (request.status === "REQUEST_CANCELLED") throw new ConflictError("This request was cancelled.");
    companyId = request.companyId;
    requestItemId = item.id;
  }
  if (companyId) {
    const company = await scoped.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new NotFoundError("Company not found.");
  }
  let contactId: string | null = null;
  if (input.contactId && ctx.userId) {
    const contact = await scoped.contact.findFirst({ where: { id: input.contactId }, select: { id: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    contactId = contact.id;
  }
  return { companyId, contactId, requestItemId };
}
