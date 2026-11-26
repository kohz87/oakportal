import type { Ctx } from "@/lib/ctx/types";

// The same client-link ctx with the signer's name as actorName, for audit rows. Only client-link ctxs are copied here.
export function signerCtx(ctx: Ctx, name: string): Ctx {
  return { ...ctx, actorName: name };
}
