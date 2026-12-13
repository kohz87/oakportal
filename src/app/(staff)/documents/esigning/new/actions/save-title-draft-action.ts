"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { idSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { ensureDraft } from "./ensure-draft";

const titleDraftSchema = z.object({
  title: z.string().trim().min(1, "Give the envelope a title.").max(200),
  companyId: idSchema.nullable(),
});

// Makes the draft from a title typed before any document is added (Save & Exit, or leaving with a title typed).
export async function saveTitleDraftAction(input: unknown): Promise<ActionResult<{ envelopeId: string }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(titleDraftSchema, input);
    const envelopeId = await ensureDraft(ctx, { envelopeId: null, companyId: parsed.companyId, title: parsed.title });
    revalidatePath("/documents/esigning");
    return { ok: true, envelopeId };
  } catch (err) {
    return mapActionError(err);
  }
}
