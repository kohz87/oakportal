"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { loadPlacedFields } from "../_data/load-placed-fields";
import { addDocumentSchema } from "../_lib/wizard-schemas";
import type { WizardField } from "../_lib/wizard-types";
import { mapActionError } from "../../../../_shared/map-action-error";
import { discardFreshDraft } from "./discard-fresh-draft";
import { ensureDraft } from "./ensure-draft";

export interface AddedDocument {
  envelopeId: string;
  envelopeDocumentId: string;
  pageCount: number;
  hash: string;
  /** The fields the signers already chosen got on its signature blocks. */
  placed?: WizardField[];
}

// A refused first document takes its brand-new draft back, so nothing is left behind; a failure on an existing draft keeps its id.
export type AddDocumentOutcome =
  | ({ ok: true } & AddedDocument)
  | { ok: false; error: string; fieldErrors: Record<string, string[]>; envelopeId: string | null };

// Adds a vault or generated document. The first document also starts the draft, titled as typed, or from the document.
export async function addDocumentAction(input: unknown): Promise<AddDocumentOutcome> {
  let envelopeId: string | null = null;
  let created = false;
  let ctx: Awaited<ReturnType<typeof requireCtx>> | null = null;
  try {
    ctx = await requireCtx();
    const parsed = parseOrThrow(addDocumentSchema, input);
    created = !parsed.envelopeId;
    envelopeId = await ensureDraft(ctx, {
      envelopeId: parsed.envelopeId,
      companyId: parsed.companyId,
      title: parsed.title || defaultEnvelopeTitle([parsed.name]),
    });
    const source =
      parsed.source === "VAULT"
        ? { kind: "VAULT" as const, vaultDocumentId: parsed.documentId }
        : { kind: "GENERATED" as const, generatedDocumentId: parsed.documentId };
    const added = await addEnvelopeDocument(ctx, { envelopeId, source });
    revalidatePath("/documents/esigning");
    return { ok: true, envelopeId, envelopeDocumentId: added.envelopeDocumentId, pageCount: added.pageCount, hash: added.originalHash, placed: await loadPlacedFields(ctx, envelopeId, added.placedFieldIds) };
  } catch (err) {
    if (ctx && envelopeId) envelopeId = await discardFreshDraft(ctx, envelopeId, created);
    return { ...mapActionError(err), envelopeId };
  }
}
