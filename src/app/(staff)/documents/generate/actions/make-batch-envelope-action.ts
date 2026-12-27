"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { CompanySeal, DocumentSeal } from "@/lib/seal/document-seal";
import { envelopeFailure, type EnvelopeFailure } from "@/server/generation/signing/envelope-failure";
import { makeBatchEnvelope, type MadeEnvelope } from "@/server/generation/signing/make-batch-envelope";
import type { ActionFailure } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface MakeBatchEnvelopeInput {
  batchId: string;
  companyId: string;
  documentIds: string[];
  /** The company's documents of the batch that stay out of it. */
  leftOut?: string[];
  /** Of what this page showed, by the documents' ids; a document it did not show as it will be is not in it. */
  seal: { documents: CompanySeal["documents"]; signers: DocumentSeal | null };
  /** The names it lists them under, by their ids. */
  names?: Record<string, string>;
}

// Makes one company's draft envelope in e-signing. A failure says why, what can be done about it, and which draft envelope it left, if any.
export async function makeBatchEnvelopeAction(input: MakeBatchEnvelopeInput): Promise<({ ok: true } & MadeEnvelope) | (ActionFailure & EnvelopeFailure)> {
  const ctx = await requireCtx();
  try {
    const made = await makeBatchEnvelope(ctx, input);
    revalidatePath("/documents/esigning");
    revalidatePath("/documents/generated");
    return { ok: true, ...made };
  } catch (err) {
    return { ...mapActionError(err), ...(await envelopeFailure(ctx, input, err)) };
  }
}
