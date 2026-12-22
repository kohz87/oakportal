"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { mapActionError } from "../../../../_shared/map-action-error";
import type { AddedDocument } from "./add-document-action";
import { discardFreshDraft } from "./discard-fresh-draft";
import { ensureDraft } from "./ensure-draft";
import { readUploadFile } from "./read-upload-file";

export type UploadOutcome =
  | ({ ok: true; name: string } & AddedDocument)
  | { ok: false; error: string; fieldErrors: Record<string, string[]>; envelopeId: string | null };

// Adds an uploaded PDF to the envelope from a form post (the file input in step 1).
export async function uploadDocumentAction(formData: FormData): Promise<UploadOutcome> {
  let envelopeId: string | null = null;
  let created = false;
  let ctx: Awaited<ReturnType<typeof requireCtx>> | null = null;
  try {
    ctx = await requireCtx();
    const file = await readUploadFile(formData.get("file"));
    const envelopeIdValue = String(formData.get("envelopeId") ?? "");
    const companyIdValue = String(formData.get("companyId") ?? "");
    created = !envelopeIdValue;
    envelopeId = await ensureDraft(ctx, {
      envelopeId: envelopeIdValue || null,
      companyId: companyIdValue || null,
      title: String(formData.get("title") ?? "").trim().slice(0, 200) || defaultEnvelopeTitle([file.name]),
    });
    const added = await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "UPLOAD", file } });
    revalidatePath("/documents/esigning");
    return { ok: true, name: file.name, envelopeId, envelopeDocumentId: added.envelopeDocumentId, pageCount: added.pageCount, hash: added.originalHash };
  } catch (err) {
    if (ctx && envelopeId) envelopeId = await discardFreshDraft(ctx, envelopeId, created);
    return { ...mapActionError(err), envelopeId };
  }
}
