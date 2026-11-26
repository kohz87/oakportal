"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { addDocumentSchema } from "../_lib/wizard-schemas";
import { mapActionError } from "../../../../_shared/map-action-error";
import { ensureDraft } from "./ensure-draft";

export interface AddedDocument {
  envelopeId: string;
  envelopeDocumentId: string;
  pageCount: number;
}

// A failure keeps the draft id when the draft was created, so a retry adds to the same envelope.
export type AddDocumentOutcome =
  | ({ ok: true } & AddedDocument)
  | { ok: false; error: string; fieldErrors: Record<string, string[]>; envelopeId: string | null };

// Adds a vault or generated document. The first document also starts the draft, titled from the document.
export async function addDocumentAction(input: unknown): Promise<AddDocumentOutcome> {
  let envelopeId: string | null = null;
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(addDocumentSchema, input);
    envelopeId = await ensureDraft(ctx, {
      envelopeId: parsed.envelopeId,
      companyId: parsed.companyId,
      title: defaultEnvelopeTitle([parsed.name]),
    });
    const source =
      parsed.source === "VAULT"
        ? { kind: "VAULT" as const, vaultDocumentId: parsed.documentId }
        : { kind: "GENERATED" as const, generatedDocumentId: parsed.documentId };
    const added = await addEnvelopeDocument(ctx, { envelopeId, source });
    revalidatePath("/documents/esigning");
    return { ok: true, envelopeId, envelopeDocumentId: added.envelopeDocumentId, pageCount: added.pageCount };
  } catch (err) {
    return { ...mapActionError(err), envelopeId };
  }
}
