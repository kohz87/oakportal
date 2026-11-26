import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRequestLink } from "./build-request-link";
import { publicBaseUrl } from "./public-base-url";
import { REQUEST_RESOURCE } from "./request-resource";
import { requestIdSchema } from "./schemas";

// The public link of a request, decrypted for staff so they can copy it again. A cancelled request has no open link.
export async function getRequestLink(ctx: Ctx, requestId: string): Promise<string> {
  const id = parseOrThrow(requestIdSchema, requestId);
  await requirePermission(ctx, REQUEST_RESOURCE, "read");
  const request = await getScopedDb(ctx).clientRequest.findFirst({
    where: { id },
    select: { status: true, publicTokenEncrypted: true },
  });
  if (!request || !request.publicTokenEncrypted) throw new NotFoundError("Document request not found.");
  if (request.status === "REQUEST_CANCELLED") throw new ConflictError("This request was cancelled, so its link is closed.");
  return buildRequestLink(publicBaseUrl(), decryptText(request.publicTokenEncrypted));
}
