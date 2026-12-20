"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { acceptSmallerAcraRegister } from "@/server/acra/sync/accept-smaller-acra-register";
import { startAcraSync, type StartAcraSyncResult } from "@/server/acra/sync/start-acra-sync";

export type AcceptSmallerAcraRegisterState = StartAcraSyncResult;

// Accepts the smaller register for the next sync, then starts that sync (a forced one, in the background). refusal is the drops the person saw. The checks are in the two services; nothing is started when accepting is refused.
export async function acceptSmallerAcraRegisterAction(refusal: string): Promise<AcceptSmallerAcraRegisterState> {
  try {
    const ctx = await requireCtx();
    const accepted = await acceptSmallerAcraRegister(ctx, refusal);
    if (!accepted.ok) return accepted;
    return await startAcraSync(ctx, { afterAccepting: true });
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }
}
