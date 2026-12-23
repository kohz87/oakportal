"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { sendBatchCompany, type SentCompany } from "@/server/generation/signing/send-batch-company";
import { sendFailure, type SendFailure } from "@/server/generation/signing/send-failure";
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
  /** Of what this page showed, by the documents' ids; the server sends nothing else. */
  seal: CompanySeal;
  /** The documents of a Word file that nobody has to sign. */
  onlyToRead: string[];
}

// Hands one company's documents to e-signing and sends them. A failure says why, what can be done about it, and which draft envelope it left, if any.
export async function sendBatchCompanyAction(input: SendBatchCompanyInput): Promise<({ ok: true } & SentCompany) | (ActionFailure & SendFailure)> {
  const ctx = await requireCtx();
  try {
    const sent = await sendBatchCompany(ctx, input);
    revalidatePath("/documents/esigning");
    revalidatePath("/documents/generated");
    return { ok: true, ...sent };
  } catch (err) {
    return { ...mapActionError(err), ...(await sendFailure(ctx, input, err)) };
  }
}
