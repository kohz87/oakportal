"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { findBatchEnvelope } from "@/server/generation/signing/find-batch-envelope";
import { sendBatchCompany, type SentCompany } from "@/server/generation/signing/send-batch-company";
import type { ActionFailure } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface SendBatchCompanyInput {
  batchId: string;
  companyId: string;
  signers: { key: string; email: string }[];
  message: string;
  inTurn: boolean;
  remindEvery: number | null;
  /** False: the envelope is made ready in e-signing and not sent. */
  send: boolean;
  /** The drafts as this page made or last showed them (ShownDraft); the server sends nothing else. */
  drafts: { id: string; title: string; revision: number | null }[];
  /** The documents of a Word file that nobody has to sign. */
  onlyToRead: string[];
}

// Hands one company's documents to e-signing and sends them. A failure says why, and which draft envelope it left, if any.
export async function sendBatchCompanyAction(input: SendBatchCompanyInput): Promise<({ ok: true } & SentCompany) | (ActionFailure & { envelopeId: string | null })> {
  const ctx = await requireCtx();
  try {
    const sent = await sendBatchCompany(ctx, input);
    revalidatePath("/documents/esigning");
    revalidatePath("/documents/generated");
    return { ok: true, ...sent };
  } catch (err) {
    return { ...mapActionError(err), envelopeId: await findBatchEnvelope(ctx, input.batchId, input.companyId).catch(() => null) };
  }
}
