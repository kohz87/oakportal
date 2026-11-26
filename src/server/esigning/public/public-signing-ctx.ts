import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import type { Ctx } from "@/lib/ctx/types";

// The ctx for one signer on a signing link: a client-link ctx whose linkId is the recipient id.
export function publicSigningCtx(workspaceId: string, recipientName: string, recipientId: string): Ctx {
  return makeClientLinkCtx(workspaceId, recipientName, recipientId);
}
