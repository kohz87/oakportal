import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { effectiveDateChangeText } from "@/lib/live-doc/effective-date-change-text";
import { marginsInPage } from "@/lib/templates/margins/margins-in-page";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { documentLetterRule } from "./document-letter-rule";
import { isWordDocument } from "./is-word-document";
import { readDraftLive } from "./live/read-draft-live";
import { loadLiveDocument } from "./load-live-document";
import { textStops } from "./text-stops";
import { versionLetter } from "./versions/version-letter";
import { readEditableHtml } from "./read-editable-html";
import { documentRefSchema } from "./schemas";

// A document with the HTML the editor opens (a Word document is edited as its Word file instead). Anyone who can read generated documents may open it; saving needs update.
export async function getEditableDocument(ctx: Ctx, input: unknown) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  const { live, repaired, mended, date } = await readDraftLive(ctx, doc);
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
    live,
    // It shows something else than it printed last, which prints once it is saved: a mistake of an old template mended (mended), or another effective date (dateNotice says why).
    repaired,
    mended,
    dateNotice: date && effectiveDateChangeText(date),
    // What its text says that keeps a draft from being finalised, in words (what-stops-finalising.ts).
    stops: doc.status === "DRAFT" ? await textStops(ctx, doc) : [],
    html: readEditableHtml(doc.content),
    follows: documentLetterRule(doc.content) === "now",
    letter: versionLetter({ content: doc.content, contentJson: null }),
    margins: marginsInPage(doc.content),
    // What the page it prints on goes by (load-document-paper.ts), and its font while it has no letter of its own.
    templateId: doc.templateId,
    pageSize: doc.pageSize,
    useLetterhead: doc.useLetterhead,
    plainFont: doc.content && pageFontOf(doc.content) === "georgia" ? ("georgia" as const) : ("gelasio" as const),
  };
}
