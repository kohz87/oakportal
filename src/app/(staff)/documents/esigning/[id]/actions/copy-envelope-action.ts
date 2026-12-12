"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { wizardResumeHref } from "../../new/_lib/wizard-resume-href";
import { ESIGNING_LIST_HREF } from "../../new/_lib/esigning-list-href";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Copies a voided, declined or expired envelope into a new draft, then opens the wizard on it for review.
export async function copyEnvelopeAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  let target = "";
  try {
    const ctx = await requireCtx();
    const copied = await copyEnvelopeAsDraft(ctx, { envelopeId });
    revalidateEnvelope(copied.envelopeId);
    target = wizardResumeHref(copied.envelopeId, ESIGNING_LIST_HREF);
  } catch (err) {
    return toEsigningActionState(err);
  }
  redirect(target);
}
