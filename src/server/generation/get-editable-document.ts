import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { marginsInPage } from "@/lib/templates/margins/margins-in-page";
import { repairOldConversion } from "@/lib/templates/old-conversion/repair-old-conversion";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { documentLetterRule } from "./document-letter-rule";
import { isWordDocument } from "./is-word-document";
import { readStoredLive } from "./live/read-stored-live";
import { loadLiveDocument } from "./load-live-document";
import { versionLetter } from "./versions/version-letter";
import { readEditableHtml } from "./read-editable-html";
import { documentRefSchema } from "./schemas";

// A document with the HTML the editor opens (a Word document is edited as its Word file instead). Anyone who can read generated documents may open it; saving needs update.
export async function getEditableDocument(ctx: Ctx, input: unknown) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  const live = readStoredLive(doc);
  // A draft made from an old conversion shows its dates and resolutions as they should be, to save; what is finalised stays as it is.
  const mended = live && doc.status === "DRAFT" ? repairOldConversion(live.doc) : live?.doc;
  return {
    id: doc.id,
    title: doc.title,
    status: doc.status,
    signed: doc.signedAt !== null,
    revision: doc.revision,
    isWord: isWordDocument(doc),
    companyId: doc.companyId,
    templateName: doc.templateNameNote,
    templateVersion: doc.templateVersion,
    // Set for a document with live fields; the others are edited as HTML.
    live: live && mended ? { ...live, doc: mended } : null,
    repaired: live !== null && mended !== live.doc,
    html: readEditableHtml(doc.content),
    follows: documentLetterRule(doc.content) === "now",
    letter: versionLetter({ content: doc.content, contentJson: null }),
    margins: marginsInPage(doc.content),
  };
}
