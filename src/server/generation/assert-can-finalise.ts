import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { PDF_UNAVAILABLE_NOTE } from "@/lib/templates/word-template-notes";
import { assertNeedsConfirmed } from "./assert-needs-confirmed";
import { assertNoDeadRefs } from "./assert-no-dead-refs";
import { assertNoMissingPlaceholders } from "./assert-no-missing-placeholders";
import { assertIdsInFull } from "./live/assert-ids-in-full";
import type { loadLiveDocument } from "./load-live-document";
import { loadOpenPoints } from "./load-open-points";

// Everything a document needs before it is finalised; gives its PDF. Of several that go together all are asked first, so that none is finalised when another cannot be. confirmed: what is open in it that a person was shown and means so.
export async function assertCanFinalise(ctx: Ctx, doc: Awaited<ReturnType<typeof loadLiveDocument>>, confirmed: readonly string[] = []): Promise<{ pdfFileId: string; open: string[] }> {
  if (doc.status !== "DRAFT") throw new ConflictError("Only a draft can be finalised.");
  if (!doc.pdfFileId) {
    throw new ConflictError(isOakDocTemplate(doc.contentJson) ? PDF_UNAVAILABLE_NOTE + ". Finalising needs a PDF." : "Generate the PDF before finalising.");
  }
  const open = (await loadOpenPoints(ctx, [doc.id])).get(doc.id)!;
  // First what no answer mends: a missing section, a scope of work, dates nobody has seen put right.
  if (open.stops?.length) throw new ConflictError(open.stops[0]!);
  await assertNoMissingPlaceholders(ctx, doc);
  assertNoDeadRefs(doc);
  await assertIdsInFull(ctx, doc);
  assertNeedsConfirmed(doc.title, open, confirmed);
  return { pdfFileId: doc.pdfFileId, open: open.needs };
}
