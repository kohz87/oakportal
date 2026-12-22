"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCtx } from "@/lib/auth/require-ctx";
import { internalId } from "@/lib/validation/internal-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { loadPickerRoot } from "@/server/sharepoint/picker/load-picker-root";
import { pickerCompanyId } from "@/server/sharepoint/picker/picker-company-id";
import { readPickedPdf, type PickedPdf } from "@/server/sharepoint/picker/read-picked-pdf";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { mapActionError } from "../../../../_shared/map-action-error";
import type { AddedDocument } from "./add-document-action";
import { discardFreshDraft } from "./discard-fresh-draft";
import { ensureDraft } from "./ensure-draft";

const inputSchema = z.object({
  envelopeId: z.string().min(1).max(100).nullable(),
  companyId: z.string().min(1).max(100).nullable(),
  itemIds: z.array(internalId(512)).min(1).max(20),
  // What the person typed as the title before the first document; empty means name it from the documents.
  title: z.string().trim().max(200).optional(),
});

export type SharePointAddOutcome =
  // title: the one a draft made by this request was given.
  | { ok: true; envelopeId: string; title: string; added: (AddedDocument & { name: string; itemId: string })[]; failed: { name: string; error: string }[] }
  | { ok: false; error: string; fieldErrors: Record<string, string[]>; envelopeId: string | null };

// Copies the picked SharePoint PDFs into the envelope (each becomes a stored copy with source SharePoint), ONE AT A TIME: a file is read from SharePoint (under
// the folder the server worked out) and added before the next is read, so only one file is ever held in memory. The first file that can be read also starts
// the draft. A file that cannot be read or added is listed in failed and the others still go in; when none is added, a draft this request made is taken back.
export async function addSharePointDocumentsAction(input: unknown): Promise<SharePointAddOutcome> {
  let envelopeId: string | null = null;
  let created = false;
  let ctx: Awaited<ReturnType<typeof requireCtx>> | null = null;
  try {
    ctx = await requireCtx();
    const parsed = parseOrThrow(inputSchema, input);
    const companyId = await pickerCompanyId(ctx, parsed);
    const picker = await loadPickerRoot(ctx, companyId);
    created = !parsed.envelopeId;
    const failed: { name: string; error: string }[] = [];
    const added: (AddedDocument & { name: string; itemId: string })[] = [];
    let title = "";
    for (const itemId of parsed.itemIds) {
      let file: PickedPdf;
      try {
        file = await readPickedPdf(picker, itemId);
      } catch (err) {
        failed.push({ name: "A file", error: mapActionError(err).error });
        continue;
      }
      // The title only needs the first name and how many were picked ("Deed and 2 more").
      title ||= parsed.title || defaultEnvelopeTitle([file.name, ...parsed.itemIds.slice(1).map(() => "")]);
      envelopeId ??= await ensureDraft(ctx, { envelopeId: parsed.envelopeId, companyId, title });
      try {
        const result = await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "SHAREPOINT", driveId: file.driveId, itemId: file.itemId, file: { name: file.name, bytes: file.bytes } } });
        added.push({ envelopeId, envelopeDocumentId: result.envelopeDocumentId, pageCount: result.pageCount, hash: result.originalHash, name: file.name, itemId: file.itemId });
      } catch (err) {
        failed.push({ name: file.name, error: mapActionError(err).error });
      }
    }
    if (added.length === 0) {
      envelopeId = envelopeId ? await discardFreshDraft(ctx, envelopeId, created) : null;
      return { ok: false, error: failed[0]?.error ?? "No document was added.", fieldErrors: {}, envelopeId };
    }
    revalidatePath("/documents/esigning");
    return { ok: true, envelopeId: envelopeId ?? "", title, added, failed };
  } catch (err) {
    if (ctx && envelopeId) envelopeId = await discardFreshDraft(ctx, envelopeId, created);
    return { ...mapActionError(err), envelopeId };
  }
}
