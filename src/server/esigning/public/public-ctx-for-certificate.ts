import { makeClientLinkCtx } from "@/lib/ctx/client-link-ctx";
import type { Ctx } from "@/lib/ctx/types";

// The ctx for the public certificate page: a client-link ctx whose linkId is the envelope id.
export function certificateCtx(workspaceId: string, envelopeId: string): Ctx {
  return makeClientLinkCtx(workspaceId, "Certificate check", envelopeId);
}
